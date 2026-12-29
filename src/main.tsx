import React from 'react'
import ReactDOM from 'react-dom/client'
import './index.css'
import { onAdminHost } from './admin/host'

// The Worker adds this tag when the page is served on a shop's subdomain or custom domain (backend/src/lib/assets.ts).
const onShopHost = document.querySelector('meta[name="shefly-app"]')?.getAttribute('content') === 'storefront'

const render = ({ default: App }: { default: React.ComponentType }) => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  )
}

// Without this, a dropped connection here leaves a blank page.
const showLoadError = () => {
  const box = document.createElement('div')
  box.setAttribute('role', 'alert')
  box.className = 'flex min-h-dvh flex-col items-center justify-center gap-4 bg-[#f1f2f4] p-6 text-center text-sm text-[#111317]'
  box.textContent = "We couldn't load this page. Check your internet connection, then try again."
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'rounded-lg bg-[#16181d] px-5 py-3 text-sm font-semibold text-white'
  button.textContent = 'Try again'
  button.onclick = () => window.location.reload()
  box.append(button)
  document.getElementById('root')!.replaceChildren(box)
}

// Loaded separately so shoppers don't download the dashboard. Keep these as separate statements: in one
// conditional expression, Vite preloads them all.
if (onShopHost) {
  void import('./ShopApp').then(render).catch(showLoadError)
} else if (onAdminHost) {
  void import('./admin/AdminApp').then(render).catch(showLoadError)
} else {
  void import('./SellerApp').then(render).catch(showLoadError)
}
