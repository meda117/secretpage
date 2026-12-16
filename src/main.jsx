import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

// Silence internal debug/error logs in production to avoid leaking implementation details
if (import.meta.env.PROD) {
  console.log = () => {}
  console.debug = () => {}
  console.info = () => {}
  console.warn = () => {}
  console.error = () => {}
}

// Automatic stale-cache detector: clears old Cache Storage & reloads once if a newer build is live
async function checkForNewerVersion() {
  if (!import.meta.env.PROD || typeof __APP_BUILD_ID__ === 'undefined') return
  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    })
    if (!res.ok) return
    const data = await res.json()
    if (data?.v && data.v !== __APP_BUILD_ID__) {
      const reloadKey = `sp_reloaded_${data.v}`
      if (sessionStorage.getItem(reloadKey)) return
      sessionStorage.setItem(reloadKey, '1')

      // Clear any browser Cache Storage entries
      if ('caches' in window) {
        const names = await caches.keys()
        await Promise.all(names.map((n) => caches.delete(n)))
      }
      // Update any registered service workers
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations()
        await Promise.all(regs.map((r) => r.update().catch(() => {})))
      }
      window.location.reload()
    }
  } catch {}
}

checkForNewerVersion()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
