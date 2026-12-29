import { onLandingHost, onSellerHost } from '../lib/site'

const onRealHost = window.location.hostname === 'admin.shefly.store'

/** admin.shefly.store shows only the admin page. Locally and on Vercel previews it is at /admin. */
export const onAdminHost = onRealHost || (!onLandingHost && !onSellerHost && window.location.pathname === '/admin')

export const ADMIN_PATH = onRealHost ? '/' : '/admin'
