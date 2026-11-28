// Holds the application data, saves it in the browser and, when VITE_API_URL is set, in the Flask API.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { createSeed } from '../data/seed.js'
import { createSimulation } from './simulator.js'
import { can, runAction } from './erp.js'

const API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
const WORKSPACE = import.meta.env.VITE_WORKSPACE || 'demo'
const KEY = 'digitalboost-v1'
const URL_ = `${API}/api/workspaces/${WORKSPACE}`

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

const fresh = () => ({ erp: createSeed(), simulation: createSimulation() })

function readCache() {
  try {
    const c = JSON.parse(localStorage.getItem(KEY))
    if (c?.data?.erp?.items && c.data.simulation?.plan) return c
  } catch { /* storage unavailable or damaged: start fresh */ }
  return null
}

async function request(method, body) {
  const res = await fetch(URL_, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(70000),
  })
  return { status: res.status, body: await res.json().catch(() => ({})) }
}

export function StoreProvider({ children }) {
  const [initial] = useState(() => readCache() || { data: fresh(), revision: 0, dirty: true })
  const [data, setData] = useState(initial.data)
  const [role, setRole] = useState('Management')
  const [toasts, setToasts] = useState([])
  const [sync, setSync] = useState(API ? 'connecting' : 'local')
  const box = useRef({ data: initial.data, revision: initial.revision, dirty: initial.dirty, saving: false, ready: !API })
  const toastId = useRef(0)

  const notify = useCallback((message, type = 'success') => {
    const id = ++toastId.current
    setToasts((t) => [...t.slice(-3), { id, message, type }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000)
  }, [])

  const cache = useCallback(() => {
    const { data: d, revision, dirty } = box.current
    try { localStorage.setItem(KEY, JSON.stringify({ data: d, revision, dirty })) } catch { /* optional */ }
  }, [])

  const adopt = useCallback((body) => {
    const next = { erp: body.erp, simulation: body.simulation }
    Object.assign(box.current, { data: next, revision: body.revision, dirty: false })
    setData(next)
    cache()
  }, [cache])

  const flush = useCallback(async () => {
    const b = box.current
    if (!API || !b.ready || b.saving) return
    b.saving = true
    try {
      while (b.dirty) {
        b.dirty = false
        setSync('saving')
        const res = await request('PUT', { revision: b.revision, ...b.data })
        if (res.status === 200) b.revision = res.body.revision
        else if (res.status === 409) {
          adopt(res.body)
          notify('The data changed on another device, so the server version was loaded. Please repeat your last change.', 'error')
        } else {
          b.dirty = true
          throw new Error(res.body.error || `Server error ${res.status}`)
        }
        cache()
      }
      setSync('saved')
    } catch (error) {
      b.dirty = true
      cache()
      setSync('offline')
      notify(`Saved in this browser only. ${error.message}`, 'error')
    } finally {
      b.saving = false
    }
  }, [adopt, cache, notify])

  const connect = useCallback(async () => {
    const b = box.current
    setSync('connecting')
    try {
      const res = await request('GET')
      if (res.status === 200 && !(b.dirty && b.revision === res.body.revision)) adopt(res.body)
      else if (res.status === 404) Object.assign(b, { revision: 0, dirty: true })
      else if (res.status !== 200) throw new Error()
      b.ready = true
      setSync('saved')
      flush()
    } catch {
      b.ready = true
      setSync('offline')
    }
  }, [adopt, flush])

  useEffect(() => {
    if (!API) return
    const timer = setTimeout(connect, 0)
    return () => clearTimeout(timer)
  }, [connect])

  useEffect(() => { cache() }, [cache])

  const commit = useCallback((next) => {
    Object.assign(box.current, { data: next, dirty: true })
    setData(next)
    cache()
    flush()
  }, [cache, flush])

  // Run an ERP business action. Returns true when it succeeded.
  const act = useCallback((name, payload) => {
    if (!can(role, name)) {
      notify(`The ${role} role is not allowed to do this.`, 'error')
      return false
    }
    try {
      const result = runAction(box.current.data.erp, name, payload)
      commit({ ...box.current.data, erp: result.state })
      notify(result.message)
      return true
    } catch (error) {
      notify(error.message, 'error')
      return false
    }
  }, [role, commit, notify])

  // Run a simulator function. Returns true when it succeeded.
  const sim = useCallback((fn, ...args) => {
    try {
      commit({ ...box.current.data, simulation: fn(box.current.data.simulation, ...args) })
      return true
    } catch (error) {
      notify(error.message, 'error')
      return false
    }
  }, [commit, notify])

  const resetERP = () => { commit({ ...box.current.data, erp: createSeed() }); notify('Demo ERP data restored.') }
  const resetSimulation = () => { commit({ ...box.current.data, simulation: createSimulation() }); notify('Simulation restarted at week 0.') }

  const value = {
    erp: data.erp, simulation: data.simulation, role, setRole, act, sim, resetERP, resetSimulation,
    toasts, notify, sync, retry: connect,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
