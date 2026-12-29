import { getApps, initializeApp } from 'firebase/app'
import {
  GoogleAuthProvider,
  getAuth,
  isSignInWithEmailLink,
  sendSignInLinkToEmail,
  signInWithEmailLink,
  signInWithPopup,
  signOut,
  type UserCredential,
} from 'firebase/auth'

const env = (import.meta as { env?: Record<string, string | undefined> }).env || {}

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || 'AIzaSyCMDj39kR_YtwSwQWlsrT20fQH0vRPtGHU',
  // Shown in the Google popup. Needs the /__/auth rewrite in vercel.json and this address in Google's redirect URIs.
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'account.shefly.store',
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'shelfy-eb897',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || 'shelfy-eb897.firebasestorage.app',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '291312548642',
  appId: env.VITE_FIREBASE_APP_ID || '1:291312548642:web:1690a58eabd5b8351e437b',
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID || 'G-3CEDDZC6ES',
}

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig)
export const auth = getAuth(app)

const EMAIL_STORAGE_KEY = 'shefly.emailForSignIn'

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/invalid-action-code': 'This sign-in link is invalid or has already been used.',
  'auth/expired-action-code': 'This sign-in link has expired. Please request a new one.',
  'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
  'auth/popup-closed-by-user': 'Sign-in popup was closed before completing.',
  'auth/popup-blocked': 'Sign-in popup was blocked by your browser.',
  'auth/cancelled-popup-request': 'Sign-in request was cancelled.',
  'auth/invalid-api-key': 'Firebase API key is not configured. Add VITE_FIREBASE_API_KEY in client/.env.',
}

function formatFirebaseError(err: unknown, providerLabel = 'This sign-in method'): Error {
  if (err && typeof err === 'object' && 'code' in err && typeof err.code === 'string') {
    if (err.code === 'auth/operation-not-allowed') {
      return new Error(`${providerLabel} is not enabled or configured in Firebase Console.`)
    }
    const friendly = AUTH_ERROR_MESSAGES[err.code]
    if (friendly) return new Error(friendly)
  }
  if (err instanceof Error) return err
  return new Error('Authentication failed. Please try again.')
}

async function extractIdentity(credential: UserCredential) {
  const idToken = await credential.user.getIdToken()
  return {
    idToken,
    uid: credential.user.uid,
    email: credential.user.email,
    name: credential.user.displayName,
  }
}

export async function sendEmailSignInLink(email: string, continuePath = '/login') {
  const normalizedEmail = email.trim()
  try {
    await sendSignInLinkToEmail(auth, normalizedEmail, {
      url: `${window.location.origin}${continuePath}`,
      handleCodeInApp: true,
    })
    window.localStorage.setItem(EMAIL_STORAGE_KEY, normalizedEmail)
  } catch (err) {
    throw formatFirebaseError(err, 'Email link sign-in')
  }
}

export function isEmailSignInLink(url = window.location.href) {
  return isSignInWithEmailLink(auth, url)
}

export function getStoredSignInEmail() {
  return window.localStorage.getItem(EMAIL_STORAGE_KEY) || ''
}

export async function completeEmailSignInLink(email: string, url = window.location.href) {
  try {
    const credential = await signInWithEmailLink(auth, email.trim(), url)
    window.localStorage.removeItem(EMAIL_STORAGE_KEY)
    return await extractIdentity(credential)
  } catch (err) {
    throw formatFirebaseError(err, 'Email link sign-in')
  }
}

export async function signInWithGoogle() {
  try {
    const provider = new GoogleAuthProvider()
    provider.setCustomParameters({ prompt: 'select_account' })
    const credential = await signInWithPopup(auth, provider)
    return await extractIdentity(credential)
  } catch (err) {
    throw formatFirebaseError(err, 'Google sign-in')
  }
}

export const getAuthToken = async () => (auth.currentUser ? auth.currentUser.getIdToken() : null)
export const getCurrentUser = () => auth.currentUser
/** How this account signs in, as far as Firebase knows. Email links count as 'password' there. */
export const getSignInMethod = () => {
  const providers = auth.currentUser?.providerData.map((p) => p.providerId) ?? []
  if (providers.includes('google.com')) return 'google'
  return providers.includes('password') ? 'email' : null
}
export const signOutUser = async () => {
  await signOut(auth)
}
