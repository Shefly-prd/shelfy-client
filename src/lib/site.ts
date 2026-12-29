const ACCOUNT_URL = 'https://account.shefly.store'
const LANDING_URL = 'https://shefly.store'

const host = window.location.hostname

/** shefly.store shows only the landing page. */
export const onLandingHost = host === 'shefly.store' || host === 'www.shefly.store'
/** account.shefly.store shows only the seller app. dash.shefly.store is its older address. */
export const onSellerHost = host === 'account.shefly.store' || host === 'dash.shefly.store'
/** admin.shefly.store shows only the platform admin page. Locally it is at /admin. */
export const onAdminHost =
  host === 'admin.shefly.store' || (!onLandingHost && !onSellerHost && window.location.pathname === '/admin')
// Anywhere else (local development, Vercel previews) has both, linked by plain paths.

/** A link to the seller app, e.g. sellerUrl('/login'). */
export const sellerUrl = (path: string) => (onLandingHost ? `${ACCOUNT_URL}${path}` : path)
/** A link to the landing page, e.g. landingUrl('/#features'). */
export const landingUrl = (path = '/') => (onSellerHost ? `${LANDING_URL}${path}` : path)

/** Date of the Terms and Privacy Policy, saved when a seller accepts them. Change it whenever their text changes. */
export const TERMS_VERSION = '2026-12-28'

/** Where "Need help?" goes. */
export const SUPPORT_HANDLE = '@AkpanSunday193'
export const MONEY_MOVES_URL = 'https://usemoneymoves.xyz'
export const SUPPORT_URL = 'https://x.com/AkpanSunday193'
