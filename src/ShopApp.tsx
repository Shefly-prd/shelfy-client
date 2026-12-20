import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Toaster } from './lib/toast'
import { ShopHostStorefront } from './pages/StorefrontPage'

/** Served on a shop's own address. Only the storefront: sign-in and dashboard pages never appear here. */
export default function ShopApp() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="*" element={<ShopHostStorefront />} />
      </Routes>
      <Toaster />
    </BrowserRouter>
  )
}
