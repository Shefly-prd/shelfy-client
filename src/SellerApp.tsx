import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthLanguage } from './components/AuthLanguage'
import { LOGIN_OPEN, onLandingHost, onSellerHost, sellerUrl, SIGNUP_OPEN } from './lib/site'
import { Toaster } from './lib/toast'
import LandingPage from './pages/LandingPage'
import { LegalPage } from './pages/LegalPage'
import LoginPage from './pages/LoginPage'
import Dashboard from './pages/Dashboard'
import DesignPreviewPage from './pages/DesignPreviewPage'
import SignupPage from './pages/SignupPage'
import OnboardingPage from './pages/OnboardingPage'
import ClaimDomainPage from './pages/ClaimDomainPage'
import SellerHome from './pages/SellerHome'
import StorefrontPage from './pages/StorefrontPage'
import WaitlistPage from './pages/WaitlistPage'

/** Seller pages opened on shefly.store continue on account.shefly.store, sign-in links included. */
function ToSellerApp() {
  useEffect(() => {
    const { pathname, search, hash } = window.location
    window.location.replace(sellerUrl(`${pathname}${search}${hash}`))
  }, [])
  return null
}

/** Landing page, sign-in and the seller dashboard. */
export default function SellerApp() {
  if (onLandingHost) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/terms" element={<LegalPage page="terms" />} />
          <Route path="/privacy" element={<LegalPage page="privacy" />} />
          <Route path="/waitlist" element={<WaitlistPage />} />
          <Route path="*" element={<ToSellerApp />} />
        </Routes>
      </BrowserRouter>
    )
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={onSellerHost ? <SellerHome /> : <LandingPage />} />
        <Route path="/terms" element={<LegalPage page="terms" />} />
        <Route path="/privacy" element={<LegalPage page="privacy" />} />
        <Route path="/waitlist" element={<WaitlistPage />} />
        <Route element={<AuthLanguage />}>
          <Route path="/login" element={LOGIN_OPEN ? <LoginPage /> : <Navigate to="/waitlist" replace />} />
          <Route path="/signup" element={SIGNUP_OPEN ? <SignupPage /> : <Navigate to="/waitlist" replace />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/claim-domain" element={SIGNUP_OPEN ? <ClaimDomainPage /> : <Navigate to="/waitlist" replace />} />
        </Route>
        <Route path="/dashboard" element={<Dashboard />} />
        {/* Shown in a frame by the store editor. */}
        <Route path="/design-preview" element={<DesignPreviewPage />} />
        {/* Preview by name; customers use the shop's own address (see ShopApp). */}
        <Route path="/store/:subdomain/*" element={<StorefrontPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster />
    </BrowserRouter>
  )
}
