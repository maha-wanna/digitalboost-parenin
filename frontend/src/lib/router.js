import { useSyncExternalStore } from 'react'

const subscribe = (cb) => {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}
const read = () => window.location.hash.replace(/^#\/?/, '') || 'about'

export const useRoute = () => useSyncExternalStore(subscribe, read)
export const go = (page) => { window.location.hash = `/${page}` }
