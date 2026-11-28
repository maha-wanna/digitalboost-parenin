import { useState } from 'react'

// A file you place in frontend/public wins. Otherwise the image on PARENIN's website is shown,
// and if neither loads, the name is written as plain text.
const SOURCES = ['/parenin-logo.png', 'https://www.parenin.com.tn/assets/images/logo.png']

export default function Logo({ className = '' }) {
  const [index, setIndex] = useState(0)
  return (
    <span className={`parenin-logo ${className}`}>
      {index < SOURCES.length
        ? <img src={SOURCES[index]} alt="PARENIN logo" onError={() => setIndex(index + 1)} />
        : <b>PARENIN</b>}
    </span>
  )
}
