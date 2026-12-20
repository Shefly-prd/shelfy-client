import { FormEvent, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { checkSubdomain, createSession, createStore, getCurrentUser } from './api'
import {
  completeEmailSignInLink,
  getStoredSignInEmail,
  isEmailSignInLink,
  sendEmailSignInLink,
  signInWithApple,
  signInWithGoogle,
} from './firebase'
import { EMPTY_PHONE, PhoneValue, toInternational } from './phone'
import { toast } from './toast'

function slugifyStoreName(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
}

export function useAuthForm(mode: 'login' | 'signup' | 'claim') {
  const navigate = useNavigate()
  const linkHandledRef = useRef(false)
  const subdomainEditedRef = useRef(false)
  const hasStoresRef = useRef(false)

  const [step, setStep] = useState<'auth' | 'subdomain'>('auth')
  const [countryCode, setCountryCode] = useState('NG')
  const [email, setEmail] = useState(() => getStoredSignInEmail())
  const [loading, setLoading] = useState(false)
  const [awaitingLinkEmailConfirm, setAwaitingLinkEmailConfirm] = useState(false)

  // Subdomain onboarding step state
  const [storeName, setStoreName] = useState('')
  const [subdomain, setSubdomain] = useState('')
  const [phone, setPhone] = useState<PhoneValue>(EMPTY_PHONE)
  const [availability, setAvailability] = useState<'checking' | 'available' | 'unavailable' | null>(null)
  const [availabilityReason, setAvailabilityReason] = useState('')

  const completeSession = async (idToken: string, name?: string | null) => {
    await createSession(idToken, name || undefined)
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
      toast.success('Confirm your email address to finish signing in.', 12000)
      return
    }

    linkHandledRef.current = true
    const finishMagicLink = async () => {
      setLoading(true)
      try {
        const identity = await completeEmailSignInLink(storedEmail)
        await completeSession(identity.idToken, identity.name)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'This sign-in link is invalid or expired.')
      } finally {
        setLoading(false)
      }
    }
    void finishMagicLink()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Already signed in: go straight to choosing the address.
  useEffect(() => {
    if (mode !== 'claim' || isEmailSignInLink()) return
    let cancelled = false
    const resumeSession = async () => {
      setLoading(true)
      try {
        const me = await getCurrentUser()
        if (cancelled) return
        hasStoresRef.current = me.stores.length > 0
        setStep('subdomain')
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
  }, [mode])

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
          setAvailabilityReason(res.reason || 'This subdomain is already taken')
        }
      } catch {
        setAvailability(null)
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [step, subdomain])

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
        await completeSession(identity.idToken, identity.name)
        return
      }
      const continuePath = { login: '/login', signup: '/signup', claim: '/claim-domain' }[mode]
      await sendEmailSignInLink(email, continuePath)
      toast.success('Check your inbox for a magic sign-in link.', 12000)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to send the sign-in link.')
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
        ...(whatsappNumber ? { whatsapp_number: whatsappNumber } : {}),
      })
      if (hasStoresRef.current) navigate('/dashboard', { replace: true, state: { storeId: store.id } })
      else navigate('/onboarding', { replace: true })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create your storefront.')
    } finally {
      setLoading(false)
    }
  }

  const handleOAuth = async (provider: 'google' | 'apple') => {
    setLoading(true)
    try {
      const identity = provider === 'google' ? await signInWithGoogle() : await signInWithApple()
      await completeSession(identity.idToken, identity.name)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to sign in.')
    } finally {
      setLoading(false)
    }
  }

  return {
    step,
    countryCode,
    setCountryCode,
    email,
    setEmail,
    loading,
    awaitingLinkEmailConfirm,
    storeName,
    handleStoreNameChange,
    subdomain,
    handleSubdomainChange,
    phone,
    setPhone,
    availability,
    availabilityReason,
    handleEmailSubmit,
    handleSubdomainSubmit,
    handleGoogle: () => handleOAuth('google'),
    handleApple: () => handleOAuth('apple'),
  }
}
