import type { StoreDesign } from './design'
import type { Currency } from './money'

const env = (import.meta as { env?: { VITE_API_BASE?: string; DEV?: boolean } }).env;
const API_BASE = env?.DEV ? env?.VITE_API_BASE || '/v1' : 'https://api.shefly.store/v1';

/** The server answered, but with an error. */
export class ApiResponseError extends Error {
  constructor(
    message: string,
    public status: number,
    public code = '',
  ) {
    super(message);
  }
}

const apiFetch = async (path: string, options: RequestInit = {}, base = API_BASE) => {
  const response = await fetch(`${base}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiResponseError(
      // Validation messages arrive as "field_name: message"; people only need the message.
      data?.error?.message?.replace(/^[a-z_][a-z_\d.]*: /, '') ||
        (response.status >= 500
          ? 'The production backend is temporarily unavailable. Please try again.'
          : `Request failed (${response.status})`),
      response.status,
      data?.error?.code,
    );
  }

  return data;
};

export const createSession = async (idToken: string, name?: string, phone?: string) => {
  return apiFetch('/auth/session', {
    method: 'POST',
    body: JSON.stringify({ id_token: idToken, name, phone }),
  });
};

export const logoutUser = async () => {
  return apiFetch('/auth/logout', { method: 'POST' });
};

export const getCurrentUser = async () => {
  return apiFetch('/auth/me') as Promise<{
    user: { id: string; email: string | null; name: string | null }
    stores: { id: string; subdomain: string; name: string; is_published: boolean }[]
  }>;
};

export const checkSubdomain = async (name: string) => {
  return apiFetch(`/subdomains/check?name=${encodeURIComponent(name)}`) as Promise<{
    name: string
    available: boolean
    reason?: string
  }>;
};

export const createStore = async (input: {
  subdomain: string
  name: string
  whatsapp_number?: string
  description?: string
  /** The plan to try for free. */
  plan?: string
  /** Version of the terms the seller ticked. */
  accepted_terms?: string
}) => {
  return apiFetch('/stores', {
    method: 'POST',
    body: JSON.stringify(input),
  }) as Promise<{ store: StoreSummary }>;
};

export interface StoreSummary {
  id: string
  subdomain: string
  url: string
  name: string
  description: string | null
  logo_url: string | null
  whatsapp_number: string
  currency: Currency
  is_published: boolean
  /** Null = the standard look. Missing until the API has been updated. */
  design?: StoreDesign | null
  payments: { network: StellarNetwork; stellar_address: string | null; moneymoves?: MoneyMovesAccount | null }
  /** 'trial' or a plan's id. Not active = the time has run out and the shop is closed. Missing until the API has been updated. */
  plan?: StorePlan
}

export interface StorePlan {
  id: string
  /** The plan being tried while `id` is 'trial'. Missing until the API has been updated. */
  trial_plan?: string | null
  expires_at: string | null
  active: boolean
}

/** The seller's own Money Moves account. `failing` = Money Moves refuses the saved key. */
export interface MoneyMovesAccount {
  name: string
  mode: 'test' | 'live'
  failing: boolean
  /** Null = not added. 'added' = nothing received yet. */
  webhook: 'added' | 'working' | 'mismatch' | null
  /** The same for every shop. */
  webhook_url: string
}

export type StellarNetwork = 'testnet' | 'mainnet'

export type ProductType = 'physical' | 'digital' | 'service'
/** Where a service happens. 'both': the customer picks at checkout. */
export type ServiceLocation = 'customer' | 'shop' | 'both'

export interface ProductItem {
  id: string
  type: ProductType
  name: string
  slug: string
  description: string | null
  /** Hundredths of `currency`. */
  price_kobo: number
  currency: Currency
  compare_at_price_kobo: number | null
  /** What shoppers see, in the shop's currency. Null = no exchange rate right now. Missing until the API has been updated. */
  shop_price_kobo?: number | null
  stock: number | null
  /** The seller's own switch. */
  out_of_stock: boolean
  /** False when switched off above, or when the quantity is 0. */
  in_stock: boolean
  is_active: boolean
  /** Services only. */
  service_location?: ServiceLocation
  service_address?: string | null
  /** Digital products: what buyers get once they have paid. */
  digital_file?: { name: string; size: number } | null
  images: { id: string; url: string }[]
}

export type OrderStatus = 'pending' | 'confirmed' | 'fulfilled' | 'cancelled'

/** Status changes the API accepts (keep in step with TRANSITIONS in backend/src/lib/orders.ts). */
export const ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['fulfilled', 'cancelled'],
  fulfilled: [],
  cancelled: [],
}

export interface OrderItem {
  id: string
  reference: string
  status: OrderStatus
  customer_name: string
  customer_phone: string | null
  /** Null only on orders placed before it was asked for. */
  customer_email: string | null
  /** The street. Older orders hold the whole address here. */
  delivery_address: string | null
  delivery_city: string | null
  delivery_state: string | null
  delivery_landmark: string | null
  note: string | null
  total_kobo: number
  currency: Currency
  paid_at: string | null
  payment_tx: string | null
  /** Missing until the API has been updated. */
  payment_method?: string | null
  payment_mode?: 'test' | 'live' | null
  archived_at: string | null
  created_at: string
  updated_at: string
  item_count?: number
}

export interface OrderDetail extends OrderItem {
  items: { id: string; name: string; quantity: number; line_total_kobo: number; service_location?: 'customer' | 'shop' | null }[]
}

export const getOrder = async (storeId: string, orderId: string) => {
  return apiFetch(`/stores/${storeId}/orders/${orderId}`) as Promise<{ order: OrderDetail }>;
};

export const getStores = async () => {
  return apiFetch('/stores') as Promise<{ stores: StoreSummary[] }>;
};

export const updateStore = async (
  storeId: string,
  input: { name?: string; description?: string | null; whatsapp_number?: string; logo_url?: string | null },
) => {
  return apiFetch(`/stores/${storeId}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  }) as Promise<{ store: StoreSummary }>;
};

export const updatePayments = async (
  storeId: string,
  input: { currency: Currency; stellar_address: string | null },
) => {
  return apiFetch(`/stores/${storeId}/payments`, {
    method: 'PUT',
    body: JSON.stringify(input),
  }) as Promise<{ store: StoreSummary }>;
};

export const connectMoneyMoves = async (storeId: string, key: string) => {
  return apiFetch(`/stores/${storeId}/payments/moneymoves`, {
    method: 'PUT',
    body: JSON.stringify({ key }),
  }) as Promise<{ moneymoves: MoneyMovesAccount }>;
};

export const saveMoneyMovesWebhook = async (storeId: string, secret: string) => {
  return apiFetch(`/stores/${storeId}/payments/moneymoves/webhook`, {
    method: 'PUT',
    body: JSON.stringify({ secret }),
  }) as Promise<{ moneymoves: MoneyMovesAccount }>;
};

export const disconnectMoneyMoves = async (storeId: string) => {
  return apiFetch(`/stores/${storeId}/payments/moneymoves`, { method: 'DELETE' }) as Promise<{ moneymoves: null }>;
};

export const saveStoreDesign = async (storeId: string, design: StoreDesign) => {
  return apiFetch(`/stores/${storeId}/design`, {
    method: 'PUT',
    body: JSON.stringify({ design }),
  }) as Promise<{ store: StoreSummary }>;
};

/** Uploads a picture for a design and returns its key. */
export const uploadDesignImage = async (storeId: string, file: File) => {
  const form = new FormData();
  form.append('file', file);
  const response = await fetch(`${API_BASE}/stores/${storeId}/design/images`, {
    method: 'POST',
    credentials: 'include',
    body: form,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error?.message || `Upload failed (${response.status})`);
  return (data as { key: string }).key;
};

/** Address of a picture saved in a design. */
export const designImageUrl = (key: string) => `${API_BASE.replace(/\/v1$/, '')}/img/${key}`;

export interface Plan {
  id: string
  name: string
  price_kobo: number
  /** How long one payment lasts. Null = it doesn't expire. */
  days: number | null
  /** Missing until the API has been updated. */
  custom_domain?: boolean
  images_per_product?: number
  reports?: boolean
  /** Ids of the store designs it includes. Null = all of them. */
  templates?: string[] | null
}

export const getPlans = async () => {
  return apiFetch('/plans') as Promise<{ plans: Plan[] }>;
};

/** Tries another plan for the rest of the free trial. */
export const switchTrialPlan = async (storeId: string, plan: string) => {
  return apiFetch(`/stores/${storeId}/plan/trial`, {
    method: 'POST',
    body: JSON.stringify({ plan }),
  }) as Promise<{ plan: StorePlan }>;
};

/** Starts paying for a plan; send the seller to `checkout_url`. */
export const startPlanCheckout = async (storeId: string, plan: string) => {
  return apiFetch(`/stores/${storeId}/plan/checkout`, {
    method: 'POST',
    body: JSON.stringify({ plan }),
  }) as Promise<{ order_id: string; checkout_url: string }>;
};

export const getPlanOrder = async (storeId: string, orderId: string) => {
  return apiFetch(`/stores/${storeId}/plan/orders/${encodeURIComponent(orderId)}`) as Promise<{ paid: boolean }>;
};

export interface ShopReports {
  /** The last 12 months, oldest first. */
  months: { month: string; orders: number; sold: number; sales: { currency: Currency; total_kobo: number }[] }[]
  /** The month `best_sellers` is for. */
  month: string
  best_sellers: { name: string; currency: Currency; quantity: number; total_kobo: number }[]
}

/** `month` as YYYY-MM; empty = this month. */
export const getReports = async (storeId: string, month: string) => {
  return apiFetch(`/stores/${storeId}/reports${month ? `?month=${month}` : ''}`) as Promise<ShopReports>;
};

export interface ShopAnalytics {
  views: number
  clicks: number
  daily: { day: string; views: number; clicks: number }[]
  /** Views by country code; 'XX' = unknown. */
  countries: { name: string; count: number }[]
  devices: { name: string; count: number }[]
  clicked: { name: string; count: number }[]
}

export const getAnalytics = async (storeId: string, days: string) => {
  return apiFetch(`/stores/${storeId}/analytics?days=${days}`) as Promise<ShopAnalytics>;
};

export interface StoreDomain {
  id: string
  hostname: string
  url: string
  status: 'pending' | 'active' | 'failed'
  /** What the seller adds at their DNS provider. The CNAME comes first. */
  dns_records: { type: string; name: string; value: string }[]
  instructions: string
  errors: string[]
}

export const getDomains = async (storeId: string) => {
  const { domains } = (await apiFetch(`/stores/${storeId}/domains`)) as { domains: StoreDomain[] };
  return domains;
};

/** The shop's own domain, if one is connected and working. */
export const getActiveDomainUrl = async (storeId: string): Promise<string | null> => {
  return (await getDomains(storeId)).find((d) => d.status === 'active')?.url ?? null;
};

export const addDomain = async (storeId: string, hostname: string) => {
  const { domain } = (await apiFetch(`/stores/${storeId}/domains`, {
    method: 'POST',
    body: JSON.stringify({ hostname }),
  })) as { domain: StoreDomain };
  return domain;
};

/** Asks Cloudflare whether the domain is ready yet. */
export const refreshDomain = async (storeId: string, domainId: string) => {
  const { domain } = (await apiFetch(`/stores/${storeId}/domains/${domainId}/refresh`, { method: 'POST' })) as { domain: StoreDomain };
  return domain;
};

export const removeDomain = async (storeId: string, domainId: string) => {
  await apiFetch(`/stores/${storeId}/domains/${domainId}`, { method: 'DELETE' });
};

export const publishStore = async (storeId: string, publish: boolean) => {
  return apiFetch(`/stores/${storeId}/${publish ? 'publish' : 'unpublish'}`, {
    method: 'POST',
  }) as Promise<{ store: StoreSummary }>;
};

export const getProducts = async (storeId: string) => {
  // The API sends at most 100 at a time.
  const limit = 100;
  const products: ProductItem[] = [];
  for (;;) {
    const page = (await apiFetch(`/stores/${storeId}/products?limit=${limit}&offset=${products.length}`)) as {
      products: ProductItem[]
      pagination: { total: number }
    };
    products.push(...page.products);
    if (page.products.length < limit || products.length >= page.pagination.total) return { products };
  }
};

export const createProduct = async (
  storeId: string,
  input: {
    type: ProductType
    name: string
    description?: string | null
    price_kobo: number
    currency: Currency
    compare_at_price_kobo?: number | null
    stock?: number | null
    out_of_stock?: boolean
    is_active?: boolean
    service_location?: ServiceLocation
    service_address?: string | null
  },
) => {
  return apiFetch(`/stores/${storeId}/products`, {
    method: 'POST',
    body: JSON.stringify(input),
  }) as Promise<{ product: ProductItem }>;
};

export const updateProduct = async (
  storeId: string,
  productId: string,
  input: {
    type?: ProductType
    name?: string
    description?: string | null
    price_kobo?: number
    currency?: Currency
    compare_at_price_kobo?: number | null
    stock?: number | null
    out_of_stock?: boolean
    is_active?: boolean
    service_location?: ServiceLocation
    service_address?: string | null
  },
) => {
  return apiFetch(`/stores/${storeId}/products/${productId}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  }) as Promise<{ product: ProductItem }>;
};

export const deleteProduct = async (storeId: string, productId: string) => {
  return apiFetch(`/stores/${storeId}/products/${productId}`, {
    method: 'DELETE',
  });
};

export const uploadProductImage = async (storeId: string, productId: string, file: File) => {
  const form = new FormData();
  form.append('file', file);

  const response = await fetch(`${API_BASE}/stores/${storeId}/products/${productId}/images`, {
    method: 'POST',
    credentials: 'include',
    body: form,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error?.message || `Upload failed (${response.status})`);
  }
  return data as { product: ProductItem };
};

export const deleteProductImage = async (storeId: string, productId: string, imageId: string) => {
  return apiFetch(`/stores/${storeId}/products/${productId}/images/${imageId}`, {
    method: 'DELETE',
  }) as Promise<{ product: ProductItem }>;
};

/** Same limit the API enforces (backend/src/config.ts). */
export const MAX_DIGITAL_FILE_BYTES = 95 * 1024 * 1024;

/** Sends a digital product's file. XMLHttpRequest, because fetch can't say how far an upload has got. */
export const uploadDigitalFile = (storeId: string, productId: string, file: File, onProgress: (percent: number) => void) =>
  new Promise<{ product: ProductItem }>((resolve, reject) => {
    const failed = () => reject(new Error('The file didn’t finish uploading. Check your internet connection and try again.'));
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', `${API_BASE}/stores/${storeId}/products/${productId}/file`);
    xhr.withCredentials = true;
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name));
    xhr.upload.onprogress = (event) => onProgress(Math.floor((event.loaded / event.total) * 100));
    xhr.onerror = failed;
    xhr.onload = () => {
      let data: { product?: ProductItem; error?: { message?: string } } = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        /* handled below */
      }
      if (xhr.status === 200 && data.product) resolve({ product: data.product });
      else if (data.error?.message) reject(new Error(data.error.message));
      else failed();
    };
    xhr.send(file);
  });

export const deleteDigitalFile = async (storeId: string, productId: string) => {
  return apiFetch(`/stores/${storeId}/products/${productId}/file`, { method: 'DELETE' }) as Promise<{ product: ProductItem }>;
};

/** Every order, or just the latest 100 with `newestOnly`. Orders placed after `seen_at` are new to the seller. */
export const getOrders = async (storeId: string, { newestOnly = false } = {}) => {
  // Archived orders come back too, so read every page rather than just the newest ones.
  const limit = 100;
  const orders: OrderItem[] = [];
  for (;;) {
    const page = (await apiFetch(`/stores/${storeId}/orders?limit=${limit}&offset=${orders.length}`)) as {
      orders: OrderItem[]
      pagination: { total: number }
      seen_at: string | null
    };
    orders.push(...page.orders);
    if (newestOnly || page.orders.length < limit || orders.length >= page.pagination.total) {
      return { orders, seen_at: page.seen_at };
    }
  }
};

export const markOrdersSeen = async (storeId: string, until: string) => {
  return apiFetch(`/stores/${storeId}/orders/seen`, {
    method: 'POST',
    body: JSON.stringify({ until }),
  }) as Promise<{ ok: true }>;
};

export const setOrderArchived = async (storeId: string, orderId: string, archived: boolean) => {
  return apiFetch(`/stores/${storeId}/orders/${orderId}/${archived ? 'archive' : 'restore'}`, {
    method: 'POST',
  }) as Promise<{ order: OrderItem }>;
};

export const updateOrderStatus = async (storeId: string, orderId: string, status: OrderStatus) => {
  return apiFetch(`/stores/${storeId}/orders/${orderId}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  }) as Promise<{ order: OrderItem }>;
};

// --- public storefront (no sign-in) --------------------------------------------

export interface PublicStore {
  subdomain: string
  name: string
  description: string | null
  logo_url: string | null
  whatsapp_number?: string
  design?: StoreDesign | null
  /** False = hide "Powered by Shefly". */
  branding?: boolean
  currency: Currency
  /** Set when the shop is paid in USDC at checkout. */
  payment_network: StellarNetwork | null
  /** Set when naira is paid at checkout through Money Moves. */
  moneymoves_mode?: 'test' | 'live' | null
}

export interface PublicProduct {
  id: string
  type: ProductType
  name: string
  slug: string
  description: string | null
  price_kobo: number
  /** null = unlimited */
  stock: number | null
  in_stock: boolean
  /** Services only. */
  service_location?: ServiceLocation
  service_address?: string | null
  images: { id: string; url: string }[]
}

/**
 * Public storefront calls. On a shop's own address (`subdomain` null) the live Worker answers /v1/storefront on that
 * same host and works out the shop from the hostname, which also covers custom domains. Otherwise name the shop.
 */
const storefrontFetch = (subdomain: string | null, path: string, options: RequestInit = {}) =>
  subdomain === null
    ? apiFetch(`/storefront${path}`, options, '/v1')
    : apiFetch(`/storefront${path}`, { ...options, headers: { 'X-Store-Subdomain': subdomain } });

export const getPublicStorefront = async (subdomain: string | null) => {
  if (subdomain !== null && !/^[a-z0-9-]{3,30}$/.test(subdomain)) throw new ApiResponseError('Store not found', 404);
  for (let attempt = 1; ; attempt++) {
    const timeout = new AbortController();
    const timer = setTimeout(() => timeout.abort(), 10_000);
    try {
      const data = (await storefrontFetch(subdomain, '', {
        // On the API host only the header tells shops apart, so a cached reply could be another shop's.
        cache: 'no-store',
        signal: timeout.signal,
      })) as { store: PublicStore; products: PublicProduct[]; updating_prices?: boolean };
      // A reply cut off on the way must count as a failure, not as a shop without products.
      if (!data?.store || !Array.isArray(data.products)) throw new Error('Incomplete reply');
      return data;
    } catch (err) {
      const status = err instanceof ApiResponseError ? err.status : 0;
      const worthRetrying = status === 0 || status === 429 || status >= 500;
      if (!worthRetrying || attempt === 3) throw err;
    } finally {
      clearTimeout(timer);
    }
    await new Promise((resolve) => setTimeout(resolve, attempt * 800));
  }
};

/** Counts a page view or a click for the seller's analytics. Never gets in the shopper's way. */
export const trackShopEvent = (
  subdomain: string | null,
  event: { event: 'view' } | { event: 'click'; target: 'product' | 'cart' | 'whatsapp' },
) => {
  // keepalive: still sent when the click leaves the page.
  storefrontFetch(subdomain, '/events', { method: 'POST', body: JSON.stringify(event), keepalive: true }).catch(() => {});
};

export const placeStorefrontOrder = async (
  subdomain: string | null,
  input: {
    customer_name: string
    customer_phone: string
    customer_email: string
    delivery_address?: string
    delivery_city?: string
    delivery_state?: string
    delivery_landmark?: string
    note?: string
    /** For services where the customer picks. */
    service_at?: 'customer' | 'shop'
    currency: Currency
    /** What the shopper was shown. The API refuses the order if its own total differs. */
    expected_total_kobo: number
    items: { product_id: string; quantity: number }[]
  },
) => {
  return storefrontFetch(subdomain, '/orders', {
    method: 'POST',
    body: JSON.stringify(input),
  }) as Promise<{
    order: { reference: string; total_kobo: number; currency: Currency }
    /** Proves this browser placed the order. Needed for its downloads. */
    token?: string
    whatsapp_url: string | null
    payment: PaymentRequest | null
    moneymoves?: { token: string; amount_kobo: number; mode: 'test' | 'live' } | null
  }>;
};

/** `checkout_url` is where to pay, or null if the order is paid already. */
export const openMoneyMovesPayment = async (subdomain: string | null, reference: string, token: string) => {
  return storefrontFetch(subdomain, `/orders/${reference}/moneymoves`, {
    method: 'POST',
    body: JSON.stringify({ token }),
  }) as Promise<{ paid: boolean; checkout_url: string | null }>;
};

export const checkMoneyMovesPayment = async (subdomain: string | null, reference: string) => {
  return storefrontFetch(subdomain, `/orders/${reference}/moneymoves/check`, { method: 'POST' }) as Promise<{ paid: boolean }>;
};

/** `paid` means the money had already arrived, so the order wasn't cancelled. */
export const cancelMoneyMovesOrder = async (subdomain: string | null, reference: string, token: string) => {
  return storefrontFetch(subdomain, `/orders/${reference}/moneymoves/cancel`, {
    method: 'POST',
    body: JSON.stringify({ token }),
  }) as Promise<{ paid: boolean; cancelled: boolean }>;
};

export interface OrderDownload {
  name: string
  url: string
}

/** Only for the shopper who placed the order, and only once it's paid. */
export const getOrderDownloads = async (subdomain: string | null, reference: string, token: string) => {
  return storefrontFetch(subdomain, `/orders/${reference}/downloads`, {
    method: 'POST',
    body: JSON.stringify({ token }),
  }) as Promise<{ downloads: OrderDownload[] }>;
};

/** What a wallet needs to pay an order through the contract. */
export interface PaymentRequest {
  network: StellarNetwork
  network_passphrase: string
  rpc_url: string
  contract_id: string
  shop: string
  order_id: string
  /** In USDC's smallest unit. */
  amount: string
}

/** Asks the backend to find the payment on chain. Throws until it can. */
export const confirmOrderPayment = async (
  subdomain: string | null,
  reference: string,
  input: { payer: string; tx_hash?: string },
) => {
  return storefrontFetch(subdomain, `/orders/${reference}/payment`, {
    method: 'POST',
    body: JSON.stringify(input),
  }) as Promise<{ paid: boolean; paid_at: string }>;
};

export interface AdminStats {
  sellers: number
  stores: number
  /** Only the owner can invite and remove admins. */
  is_owner: boolean
}

export interface AdminPerson {
  id: string
  email: string
  /** Has a Shefly account with this email, verified. */
  joined: boolean
}

export const getAdminStats = async () => apiFetch('/admin/stats') as Promise<AdminStats>;

export const getAdmins = async () => apiFetch('/admin/admins') as Promise<{ owner: string; admins: AdminPerson[] }>;

/** `emailed` is false when the person was added but the invite couldn't be sent. */
export const inviteAdmin = async (email: string) => {
  return apiFetch('/admin/admins', { method: 'POST', body: JSON.stringify({ email }) }) as Promise<{
    email: string
    emailed: boolean
  }>;
};

export const removeAdmin = async (id: string) => apiFetch(`/admin/admins/${id}`, { method: 'DELETE' });
