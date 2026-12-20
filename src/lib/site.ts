const ACCOUNT_URL = 'https://account.shefly.store'
const LANDING_URL = 'https://shefly.store'

const host = window.location.hostname

/** shefly.store shows only the landing page. */
export const onLandingHost = host === 'shefly.store' || host === 'www.shefly.store'
/** account.shefly.store shows only the seller app. dash.shefly.store is its older address. */
export const onSellerHost = host === 'account.shefly.store' || host === 'dash.shefly.store'
// Anywhere else (local development, Vercel previews) has both, linked by plain paths.

/** A link to the seller app, e.g. sellerUrl('/login'). */
export const sellerUrl = (path: string) => (onLandingHost ? `${ACCOUNT_URL}${path}` : path)
/** A link to the landing page, e.g. landingUrl('/#features'). */
export const landingUrl = (path = '/') => (onSellerHost ? `${LANDING_URL}${path}` : path)
