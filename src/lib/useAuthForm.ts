import { FormEvent, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useT } from 'quick-translate-sdk/react'
import { checkSubdomain, createSession, createStore, getCurrentUser } from './api'
import {
  completeEmailSignInLink,
  getStoredSignInEmail,
  isEmailSignInLink,
  sendEmailSignInLink,
  signInWithGoogle,
} from './firebase'
import { rememberSignIn, type SignInMethod } from './lastSignIn'
import { EMPTY_PHONE, PhoneValue, toInternational } from './phone'
import { TERMS_VERSION } from './site'
import { slugifyStoreName } from './storeName'
import { toast } from './toast'

const NAME_KEY = 'shefly.pendingStoreName'

/**
 * The shop name typed on the landing page (/signup?name=…). Kept in this browser because an emailed
 * sign-in link comes back without it.
 */
function getPendingStoreName() {
  const name = new URLSearchParams(window.location.search).get('name')?.trim().slice(0, 80)
  if (name) window.localStorage.setItem(NAME_KEY, name)
  return name || window.localStorage.getItem(NAME_KEY) || ''
}

export type TrialPlan = 'starter' | 'pro'
const PLAN_KEY = 'shefly.pendingPlan'

/** The plan picked on the landing page (/signup?plan=…), kept the same way. */
function getPendingPlan(): TrialPlan {
  const isPlan = (value: string | null): value is TrialPlan => value === 'starter' || value === 'pro'
  const picked = new URLSearchParams(window.location.search).get('plan')
  if (isPlan(picked)) window.localStorage.setItem(PLAN_KEY, picked)
  const plan = window.localStorage.getItem(PLAN_KEY)
  return isPlan(plan) ? plan : 'pro'
}

export function useAuthForm(mode: 'login' | 'signup' | 'claim') {
  const navigate = useNavigate()
  const t = useT()
  const linkHandledRef = useRef(false)
  const subdomainEditedRef = useRef(false)
  const hasStoresRef = useRef(false)

  const [step, setStep] = useState<'auth' | 'subdomain'>('auth')
  const [email, setEmail] = useState(() => getStoredSignInEmail())
  const [loading, setLoading] = useState(false)
  const [awaitingLinkEmailConfirm, setAwaitingLinkEmailConfirm] = useState(false)

  // Subdomain onboarding step state
  const [storeName, setStoreName] = useState(() => (mode === 'signup' ? getPendingStoreName() : ''))
  const [subdomain, setSubdomain] = useState(() => slugifyStoreName(storeName))
  const [plan] = useState<TrialPlan>(() => (mode === 'signup' ? getPendingPlan() : 'pro'))
  const [phone, setPhone] = useState<PhoneValue>(EMPTY_PHONE)
  const [availability, setAvailability] = useState<'checking' | 'available' | 'unavailable' | null>(null)
  const [availabilityReason, setAvailabilityReason] = useState('')

  const completeSession = async (method: SignInMethod, idToken: string, name?: string | null) => {
    await createSession(idToken, name || undefined)
    rememberSignIn(method)
    const me = await getCurrentUser()
    hasStoresRef.current = me.stores.length > 0
    // Claiming is how an existing seller adds another shop, so only login/signup skip ahead.
    if (hasStoresRef.current && mode !== 'claim') {
      navigate('/dashboard', { replace: true })
      return
    }
    setStep('subdomain')
  }

  useEffect(() => {
    if (linkHandledRef.current || !isEmailSignInLink()) return

    const storedEmail = getStoredSignInEmail()
    if (!storedEmail) {
      setAwaitingLinkEmailConfirm(true)
      toast.success(t('notice.confirmEmail'), 12000)
      return
    }

    linkHandledRef.current = true
    const finishMagicLink = async () => {
      setLoading(true)
      try {
        const identity = await completeEmailSignInLink(storedEmail)
        await completeSession('email', identity.idToken, identity.name)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : t('notice.badLink'))
      } finally {
        setLoading(false)
      }
    }
    void finishMagicLink()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Already signed in: no need to do it again.
  useEffect(() => {
    if (isEmailSignInLink()) return
    let cancelled = false
    const resumeSession = async () => {
      setLoading(true)
      try {
        const me = await getCurrentUser()
        if (cancelled) return
        hasStoresRef.current = me.stores.length > 0
        if (hasStoresRef.current && mode !== 'claim') navigate('/dashboard', { replace: true })
        else setStep('subdomain')
      } catch {
        // Not signed in: stay on the sign-in step.
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void resumeSession()
    return () => {
      cancelled = true
    }
  }, [mode, navigate])

  useEffect(() => {
    if (step !== 'subdomain') return
    if (subdomain.length < 3) {
      setAvailability(null)
      setAvailabilityReason('')
      return
    }

    setAvailability('checking')
    const timer = setTimeout(async () => {
      try {
        const res = await checkSubdomain(subdomain)
        if (res.available) {
          setAvailability('available')
          setAvailabilityReason('')
        } else {
          setAvailability('unavailable')
          setAvailabilityReason(res.reason || t('claim.taken'))
        }
      } catch {
        setAvailability(null)
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [step, subdomain, t])

  const handleStoreNameChange = (value: string) => {
    setStoreName(value)
    if (!subdomainEditedRef.current) {
      setSubdomain(slugifyStoreName(value))
    }
  }

  const handleSubdomainChange = (value: string) => {
    subdomainEditedRef.current = true
    setSubdomain(value)
  }

  const handleEmailSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setLoading(true)
    try {
      if (isEmailSignInLink()) {
        const identity = await completeEmailSignInLink(email)
        await completeSession('email', identity.idToken, identity.name)
        return
      }
      const continuePath = { login: '/login', signup: '/signup', claim: '/claim-domain' }[mode]
      await sendEmailSignInLink(email, continuePath)
      toast.success(t('notice.checkInbox'), 12000)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('notice.linkFailed'))
    } finally {
      setLoading(false)
    }
  }

  const handleSubdomainSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setLoading(true)
    const whatsappNumber = toInternational(phone)
    try {
      const { store } = await createStore({
        subdomain,
        name: storeName.trim(),
        plan,
        accepted_terms: TERMS_VERSION, // the form can't be sent without the tick
        ...(whatsappNumber ? { whatsapp_number: whatsappNumber } : {}),
      })
      window.localStorage.removeItem(NAME_KEY)
      window.localStorage.removeItem(PLAN_KEY)
      if (hasStoresRef.current) navigate('/dashboard', { replace: true, state: { storeId: store.id } })
      else navigate('/onboarding', { replace: true })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('notice.createFailed'))
    } finally {
      setLoading(false)
    }
  }

  const handleGoogle = async () => {
    setLoading(true)
    try {
      const identity = await signInWithGoogle()
      await completeSession('google', identity.idToken, identity.name)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('notice.signInFailed'))
    } finally {
      setLoading(false)
    }
  }

  return {
    step,
    email,
    setEmail,
    loading,
    awaitingLinkEmailConfirm,
    storeName,
    handleStoreNameChange,
    subdomain,
    handleSubdomainChange,
    /** Another shop shares the trial the first one started. */
    hasStores: hasStoresRef.current,
    phone,
    setPhone,
    availability,
    availabilityReason,
    handleEmailSubmit,
    handleSubdomainSubmit,
    handleGoogle,
  }
}
