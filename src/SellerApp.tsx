import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Toaster } from './lib/toast'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import Dashboard from './pages/Dashboard'
import SignupPage from './pages/SignupPage'
import OnboardingPage from './pages/OnboardingPage'
import ClaimDomainPage from './pages/ClaimDomainPage'
import StorefrontPage from './pages/StorefrontPage'

/** Landing page, sign-in and the seller dashboard. */
export default function SellerApp() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/claim-domain" element={<ClaimDomainPage />} />
        <Route path="/dashboard" element={<Dashboard />} />
        {/* Preview by name; customers use the shop's own address (see ShopApp). */}
        <Route path="/store/:subdomain/*" element={<StorefrontPage />} />
      </Routes>
      <Toaster />
    </BrowserRouter>
  )
}
