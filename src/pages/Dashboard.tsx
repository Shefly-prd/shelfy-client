import { FormEvent, Fragment, ReactNode, useEffect, useMemo, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import Avatar from 'boring-avatars'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AnalyticsPage } from '../analytics/AnalyticsPage'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { GlyphName, PixelGlyph } from '../components/LandingParts'
import { DashboardSearch, SearchPage } from '../components/DashboardSearch'
import { DomainSettings } from '../components/DomainSettings'
import { LoadFailed } from '../components/LoadFailed'
import { OrderDetails } from '../components/OrderDetails'
import { PaymentOptions } from '../components/PaymentOptions'
import { PhoneInput } from '../components/PhoneInput'
import { ProductEditor } from '../components/ProductEditor'
import { Select } from '../components/Select'
import { SkeletonImage } from '../components/SkeletonImage'
import { StoreDesigner } from '../components/StoreDesigner'
import {
  ApiResponseError,
  getActiveDomainUrl,
  getCurrentUser,
  getProducts,
  getStores,
  logoutUser,
  ORDER_TRANSITIONS,
  OrderItem,
  OrderStatus,
  ProductItem,
  publishStore,
  setOrderArchived,
  StoreSummary,
  updateOrderStatus,
  updateStore,
} from '../lib/api'
import { TEMPLATES } from '../lib/design'
import { getSignInMethod, signOutUser } from '../lib/firebase'
import { rememberLogout } from '../lib/lastSignIn'
import { CURRENCY_NAME, formatMoney } from '../lib/money'
import { EMPTY_PHONE, parsePhone, PhoneValue, toInternational } from '../lib/phone'
import { matchesOrder, matchesProduct } from '../lib/search'
import { ignoreToasts, toast } from '../lib/toast'
import { useOrders } from '../lib/useOrders'
import { PlanCard } from '../pricing/PlanCard'
import { SidebarPlan } from '../pricing/SidebarPlan'
import { usePlan } from '../pricing/usePlan'
import { readPlanReturn, usePlanReturn } from '../pricing/usePlanReturn'
import { ReportsPage } from '../reports/ReportsPage'

/** Other words for each page, for the search. */
const PAGE_KEYWORDS: Record<NavSection, string> = {
  home: 'dashboard setup guide start',
  orders: 'sales customers archived',
  products: 'items stock prices',
  services: 'bookings',
  reports: 'sales revenue monthly best sellers money',
  analytics: 'views clicks visitors traffic country device',
  storefront: 'shop website link publish design template name logo phone whatsapp details',
  payments: 'money moves naira usdc wallet currency paid',
  settings: 'plan subscription billing domain address unpublish',
}

const SEARCH_KEYS = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'

const ORDER_STATUSES = Object.keys(ORDER_TRANSITIONS) as OrderStatus[]

type NavGroup = 'products' | 'insights'

/** Sidebar items that only open and close a list of pages. */
const NAV_GROUPS: Record<NavGroup, { label: string; icon: string }> = {
  products: { label: 'Products', icon: 'sell' },
  insights: { label: 'Insights', icon: 'monitoring' },
}

type NavSection = 'home' | 'orders' | 'products' | 'services' | 'reports' | 'analytics' | 'storefront' | 'payments' | 'settings'

export default function Dashboard() {
  const navigate = useNavigate()
  const location = useLocation()
  // Set when arriving from paying for a plan. Kept from the first render, as the address is tidied afterwards.
  const [planReturn] = useState(() => readPlanReturn(location.search))
  // Set when arriving from claiming an additional shop.
  const requestedStoreId = (location.state as { storeId?: string } | null)?.storeId ?? planReturn?.storeId
  const [section, setSection] = useState<NavSection>('home')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [openGroups, setOpenGroups] = useState<NavGroup[]>([])
  const [searching, setSearching] = useState(false)
  /** Narrows the list on screen, after "Show all" in the search. */
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [loggingOut, setLoggingOut] = useState(false)

  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [stores, setStores] = useState<StoreSummary[]>([])
  const [activeStoreId, setActiveStoreId] = useState<string | null>(null)
  const [products, setProducts] = useState<ProductItem[]>([])
  const [showArchived, setShowArchived] = useState(false)
  const [viewingOrderId, setViewingOrderId] = useState<string | null>(null)
  const [confirmArchiveId, setConfirmArchiveId] = useState<string | null>(null)
  const [archivingId, setArchivingId] = useState<string | null>(null)
  const [editingProduct, setEditingProduct] = useState<ProductItem | null | 'new'>(null)

  // Edit store details modal
  const [editingDetails, setEditingDetails] = useState(false)
  const [storeNameInput, setStoreNameInput] = useState('')
  const [storePhoneInput, setStorePhoneInput] = useState<PhoneValue>(EMPTY_PHONE)
  const [storeLogoInput, setStoreLogoInput] = useState('')
  const [designing, setDesigning] = useState(false)
  const [savingStore, setSavingStore] = useState(false)
  const [confirmUnpublish, setConfirmUnpublish] = useState(false)
  const [customDomain, setCustomDomain] = useState<{ storeId: string; url: string | null } | null>(null)

  const activeStore = useMemo(
    () => stores.find((s) => s.id === activeStoreId) || stores[0] || null,
    [stores, activeStoreId],
  )
  const { orders, setOrders, newCount } = useOrders(activeStore?.id, section === 'orders')

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setLoadFailed(false)
      try {
        const me = await getCurrentUser()
        setUserEmail(me.user.email)
        const storeListRes = await getStores()
        if (storeListRes.stores.length === 0) {
          navigate('/login', { replace: true })
          return
        }
        setStores(storeListRes.stores)
        const requested = storeListRes.stores.find((s) => s.id === requestedStoreId)
        setActiveStoreId((requested || storeListRes.stores[0]).id)
      } catch (err) {
        // Only a 401 means signed out. A bad connection or a server error doesn't.
        if (err instanceof ApiResponseError && err.status === 401) navigate('/login', { replace: true })
        else setLoadFailed(true)
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [navigate, requestedStoreId, attempt])

  const plan = usePlan(activeStore, (storeId, next) =>
    setStores((prev) => prev.map((s) => (s.id === storeId ? { ...s, plan: next } : s))),
  )
  const planPayment = usePlanReturn(planReturn, () => {
    toast.success('Payment received. Thank you!')
    navigate('/dashboard', { replace: true })
    getStores()
      .then((res) => setStores(res.stores))
      .catch(() => toast.error('Payment received. Refresh the page to see your plan.'))
  })
  // A payment can be confirmed while this page is open in the background, so look again on coming back to it.
  useEffect(() => {
    const refreshPlans = () => {
      if (document.visibilityState !== 'visible') return
      getStores()
        .then((res) =>
          setStores((prev) =>
            prev.map((s) => {
              const plan = res.stores.find((fresh) => fresh.id === s.id)?.plan
              // Unchanged shops keep their object, so nothing else reloads.
              return plan && JSON.stringify(plan) !== JSON.stringify(s.plan) ? { ...s, plan } : s
            }),
          ),
        )
        .catch(() => {
          // Only a refresh: what's on screen stays.
        })
    }
    window.addEventListener('focus', refreshPlans)
    document.addEventListener('visibilitychange', refreshPlans)
    return () => {
      window.removeEventListener('focus', refreshPlans)
      document.removeEventListener('visibilitychange', refreshPlans)
    }
  }, [])
  const activePlanPayment = planReturn?.storeId === activeStore?.id ? planPayment : 'none'

  // Stored as international digits without the +.
  const savedPhone = activeStore?.whatsapp_number ? `+${activeStore.whatsapp_number}` : ''

  useEffect(() => {
    if (!activeStore) return
    let cancelled = false

    const loadStoreData = async () => {
      try {
        const { products } = await getProducts(activeStore.id)
        if (!cancelled) setProducts(products)
      } catch (err) {
        if (!cancelled) toast.error(err instanceof Error ? err.message : 'Failed to load your products.')
      }
    }
    void loadStoreData()
    return () => {
      cancelled = true
    }
  }, [activeStore])

  const domainStoreId = activeStore?.id
  useEffect(() => {
    if (!domainStoreId) return
    let cancelled = false
    getActiveDomainUrl(domainStoreId)
      .then((url) => {
        if (!cancelled) setCustomDomain({ storeId: domainStoreId, url })
      })
      .catch(() => {
        // The subdomain address always works, so keep showing that.
      })
    return () => {
      cancelled = true
    }
  }, [domainStoreId])

  // Both come from the live API's data, never from where this page happens to be running.
  const storefrontUrl =
    (plan?.customDomain !== false && customDomain && customDomain.storeId === activeStore?.id && customDomain.url) || activeStore?.url || ''

  const switchStore = (storeId: string) => {
    setActiveStoreId(storeId)
    setEditingProduct(null)
    setProducts([])
    setSearch('')
    setShowArchived(false)
    setConfirmArchiveId(null)
  }

  const handleLogout = async () => {
    setLoggingOut(true)
    if (activeStore) rememberLogout(activeStore, getSignInMethod())
    try {
      await Promise.allSettled([logoutUser(), signOutUser()])
      navigate('/login', { replace: true })
    } finally {
      setLoggingOut(false)
    }
  }

  const setPublished = async (published: boolean) => {
    if (!activeStore) return
    setSavingStore(true)
    try {
      const res = await publishStore(activeStore.id, published)
      setStores((prev) => prev.map((s) => (s.id === res.store.id ? res.store : s)))
      setConfirmUnpublish(false)
      toast.success(res.store.is_published ? 'Storefront is now live.' : 'Storefront unpublished.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update storefront status.')
    } finally {
      setSavingStore(false)
    }
  }

  const openDetailsEditor = () => {
    if (!activeStore) return
    setStoreNameInput(activeStore.name)
    setStorePhoneInput(parsePhone(savedPhone))
    setStoreLogoInput(activeStore.logo_url || '')
    setEditingDetails(true)
  }

  const handleSaveDetails = async (e: FormEvent) => {
    e.preventDefault()
    if (!activeStore) return
    const name = storeNameInput.trim()
    const phone = toInternational(storePhoneInput)
    const logoUrl = storeLogoInput.trim()
    if (!name) {
      toast.error('Enter a store name.')
      return
    }
    if (!phone && savedPhone) {
      toast.error('Enter a contact phone number.')
      return
    }
    setSavingStore(true)
    try {
      const res = await updateStore(activeStore.id, {
        name,
        ...(phone ? { whatsapp_number: phone } : {}),
        ...(logoUrl !== (activeStore.logo_url || '') ? { logo_url: logoUrl || null } : {}),
      })
      setStores((prev) => prev.map((s) => (s.id === res.store.id ? res.store : s)))
      setEditingDetails(false)
      toast.success('Store details saved.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save your store details.')
    } finally {
      setSavingStore(false)
    }
  }

  const handleOrderStatusChange = async (orderId: string, status: OrderStatus) => {
    if (!activeStore) return
    try {
      const res = await updateOrderStatus(activeStore.id, orderId, status)
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: res.order.status, updated_at: res.order.updated_at } : o)))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update order status.')
    }
  }

  const handleArchiveOrder = async (orderId: string, archived: boolean) => {
    if (!activeStore) return
    setArchivingId(orderId)
    try {
      const { order } = await setOrderArchived(activeStore.id, orderId, archived)
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, archived_at: order.archived_at, updated_at: order.updated_at } : o)))
      toast.success(
        archived ? `Order #${order.reference} archived. Find it under Archived.` : `Order #${order.reference} restored.`,
      )
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Unable to ${archived ? 'archive' : 'restore'} this order.`)
    } finally {
      setArchivingId(null)
      setConfirmArchiveId(null)
    }
  }

  // Services are products too: same list and form, on a page of their own.
  const onServices = section === 'services'
  const noun = onServices ? 'service' : 'product'
  const serviceCount = products.filter((p) => p.type === 'service').length

  const filteredProducts = useMemo(() => {
    return products.filter((p) => (p.type === 'service') === onServices && matchesProduct(search, p))
  }, [products, search, onServices])

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => (o.archived_at !== null) === showArchived && matchesOrder(search, o))
  }, [orders, search, showArchived])

  const archivingOrder = orders.find((o) => o.id === confirmArchiveId)
  const viewingOrder = orders.find((o) => o.id === viewingOrderId)

  const navItems: { id: NavSection; label: string; icon: string; group?: NavGroup; navLabel?: string }[] = [
    { id: 'home', label: 'Home', icon: 'home' },
    { id: 'orders', label: 'Orders', icon: 'shopping_bag' },
    { id: 'products', label: 'Products', icon: 'inventory_2', group: 'products', navLabel: 'All products' },
    { id: 'services', label: 'Services', icon: 'design_services', group: 'products' },
    { id: 'reports', label: 'Reports', icon: 'bar_chart', group: 'insights' },
    { id: 'analytics', label: 'Analytics', icon: 'ads_click', group: 'insights' },
    { id: 'storefront', label: 'Online Store', icon: 'storefront' },
    { id: 'payments', label: 'Payment options', icon: 'payments' },
    { id: 'settings', label: 'Settings', icon: 'settings' },
  ]

  // Arriving on a page inside a group, from anywhere, opens that group.
  const activeGroup = navItems.find((item) => item.id === section)?.group
  useEffect(() => {
    if (activeGroup) setOpenGroups((prev) => (prev.includes(activeGroup) ? prev : [...prev, activeGroup]))
  }, [activeGroup, section])

  const toggleGroup = (group: NavGroup) =>
    setOpenGroups((prev) => (prev.includes(group) ? prev.filter((g) => g !== group) : [...prev, group]))

  // Escape closes the phone menu, as tapping outside it does.
  useEffect(() => {
    if (!mobileNavOpen) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setMobileNavOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mobileNavOpen])

  // Ctrl K, or Cmd K on a Mac. Not over another window, which may hold unsaved changes.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey) return
      event.preventDefault()
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return
      setMobileNavOpen(false)
      setSearching(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const openSearch = () => {
    setMobileNavOpen(false)
    setSearching(true)
  }

  const selectSection = (next: NavSection) => {
    setSection(next)
    setSearch('')
    setEditingProduct(null)
    setMobileNavOpen(false)
  }

  const searchPages: SearchPage[] = [
    ...navItems.map((item) => ({ label: item.label, icon: item.icon, keywords: PAGE_KEYWORDS[item.id], open: () => selectSection(item.id) })),
    {
      label: 'Customize store',
      icon: 'palette',
      keywords: 'design template theme colour color font banner layout',
      open: () => {
        selectSection('storefront')
        setDesigning(true)
      },
    },
    {
      label: 'Add product',
      icon: 'add',
      keywords: 'new create sell',
      open: () => {
        selectSection('products')
        setEditingProduct('new')
      },
    },
  ]

  const showAllFound = (list: 'products' | 'services' | 'orders', query: string) => {
    selectSection(list)
    setSearch(query)
    // Open whichever side of the orders list has something to show.
    if (list === 'orders') setShowArchived(!orders.some((o) => o.archived_at === null && matchesOrder(query, o)))
  }

  const searchFilter = search && (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#626262]">
      <span className="min-w-0 break-words">Showing results for “{search}”</span>
      <button type="button" onClick={() => setSearch('')} className="tap font-semibold text-[#1665d8] hover:underline">
        Clear search
      </button>
    </p>
  )

  // Shared by the orders table and the phone layout.
  const renderStatus = (order: OrderItem): ReactNode => (
    <Select
      label={`Status of order ${order.reference}`}
      value={order.status}
      options={ORDER_STATUSES.map((status) => ({
        value: status,
        label: status[0].toUpperCase() + status.slice(1),
        disabled: status !== order.status && !ORDER_TRANSITIONS[order.status].includes(status),
      }))}
      onChange={(status) => void handleOrderStatusChange(order.id, status)}
      disabled={ORDER_TRANSITIONS[order.status].length === 0}
      className="tap rounded-[4px] border border-neutral-300 bg-white px-2.5 py-1 text-xs"
    />
  )

  // Only orders paid online have something to show.
  const renderPaid = (order: OrderItem): ReactNode =>
    (order.currency === 'USDC' || order.payment_method === 'moneymoves') && (
      <p className={`mt-0.5 text-xs font-semibold ${order.paid_at ? 'text-[#0c5132]' : 'text-amber-800'}`}>
        {!order.paid_at ? (
          'Not paid'
        ) : order.payment_tx && activeStore ? (
          <a
            href={`https://stellar.expert/explorer/${activeStore.payments.network === 'testnet' ? 'testnet' : 'public'}/tx/${order.payment_tx}`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            Paid
          </a>
        ) : order.payment_mode === 'test' ? (
          'Paid (test)'
        ) : (
          'Paid'
        )}
      </p>
    )

  const renderArchive = (order: OrderItem): ReactNode => (
    <button
      type="button"
      disabled={archivingId === order.id}
      onClick={() =>
        showArchived ? void handleArchiveOrder(order.id, false) : setConfirmArchiveId(order.id)
      }
      className="tap rounded-[4px] border border-neutral-300 bg-white hover:bg-neutral-50 px-2.5 py-1 font-semibold text-neutral-800 disabled:opacity-50"
    >
      {showArchived ? 'Restore' : 'Archive order'}
    </button>
  )

  if (loadFailed) return <LoadFailed onRetry={() => setAttempt((n) => n + 1)} />

  if (loading) {
    return (
      <div className="min-h-dvh bg-[#f9f9f9] flex items-center justify-center text-sm text-[#626262]">
        Loading your store…
      </div>
    )
  }

  return (
    <div className="h-dvh overflow-hidden flex bg-[#f9f9f9] text-[#181818]">
      {/* Mobile backdrop */}
      {mobileNavOpen && (
        <div
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 h-full border-r border-[#e9e9e9] bg-[#f9f9f9] flex flex-col transition-all duration-200 lg:static lg:translate-x-0 ${
          sidebarCollapsed ? 'lg:w-[68px] w-60' : 'w-60'
        } ${mobileNavOpen ? 'translate-x-0' : 'invisible -translate-x-full lg:visible'}`}
      >
        {/* On short screens this part scrolls, so the plan and shop below stay in view. */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3 space-y-4">
          {/* Brand + collapse toggle */}
          <div className={`flex items-center pt-1 ${sidebarCollapsed ? 'lg:justify-center justify-between px-1' : 'justify-between px-2'}`}>
            <Link
              to="/"
              className={`text-[22px] font-bold leading-none tracking-[-0.04em] ${sidebarCollapsed ? 'lg:hidden' : ''}`}
            >
              Shefly<span className="text-[#1665d8]">.</span>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-[3px] text-[#626262] hover:bg-[#ececec] hover:text-[#181818] transition"
            >
              <span className="material-symbols-rounded text-[18px]">
                {sidebarCollapsed ? 'left_panel_open' : 'left_panel_close'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="tap lg:hidden inline-flex items-center justify-center text-[#626262] hover:text-[#181818]"
              aria-label="Close sidebar"
            >
              <span className="material-symbols-rounded text-[20px]">close</span>
            </button>
          </div>

          {/* Search */}
          <button
            type="button"
            onClick={openSearch}
            title="Search"
            aria-label="Search products, orders and pages"
            aria-haspopup="dialog"
            aria-keyshortcuts="Control+K Meta+K"
            className={`tap flex w-full items-center gap-2 rounded-[4px] border border-[#e2e2e2] bg-white px-2.5 py-2 text-xs text-[#626262] transition hover:border-neutral-400 hover:text-[#181818] ${
              sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
            }`}
          >
            <span className="material-symbols-rounded text-[17px]" aria-hidden="true">
              search
            </span>
            <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Search</span>
            {!sidebarCollapsed && (
              <span className="ml-auto hidden rounded-[3px] bg-[#ececec] px-1.5 py-0.5 text-[10px] lg:block">{SEARCH_KEYS}</span>
            )}
          </button>

          {/* Nav items */}
          <nav aria-label="Dashboard" className="space-y-px">
            {navItems.map((item, index) => {
              const { group } = item
              const open = !group || openGroups.includes(group)
              const header = group && navItems[index - 1]?.group !== group && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group)}
                  aria-expanded={open}
                  title={NAV_GROUPS[group].label}
                  className={`tap !min-h-[38px] lg:!min-h-0 flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-sm lg:py-1.5 font-medium tracking-[-0.01em] transition hover:bg-[#ececec] hover:text-[#181818] lg:text-[13px] ${
                    sidebarCollapsed ? 'lg:justify-center lg:gap-0 lg:px-0' : ''
                  } ${activeGroup === group ? 'text-[#181818]' : 'text-[#4d4d4d]'} ${activeGroup === group && !open ? 'bg-[#ececec]' : ''}`}
                >
                  <span className="material-symbols-rounded shrink-0 text-[18px]" aria-hidden="true">{NAV_GROUPS[group].icon}</span>
                  <span className={sidebarCollapsed ? 'lg:sr-only' : ''}>{NAV_GROUPS[group].label}</span>
                  <span
                    className={`material-symbols-rounded ml-auto text-[18px] transition-transform ${open ? 'rotate-180' : ''} ${sidebarCollapsed ? 'lg:hidden' : ''}`}
                    aria-hidden="true"
                  >
                    expand_more
                  </span>
                </button>
              )
              if (!open) return header && <Fragment key={item.id}>{header}</Fragment>
              const active = section === item.id
              const badge = item.id === 'orders' && newCount > 0 ? newCount : 0
              return (
                <Fragment key={item.id}>
                {header}
                <button
                  type="button"
                  onClick={() => selectSection(item.id)}
                  title={item.label}
                  aria-current={active ? 'page' : undefined}
                  aria-label={badge ? `${item.label}, ${badge} new` : undefined}
                  className={`tap !min-h-[38px] lg:!min-h-0 relative w-full flex items-center rounded-[6px] py-2 text-sm lg:py-1.5 lg:text-[13px] font-medium tracking-[-0.01em] transition ${
                    group ? 'gap-2 pl-9 pr-2.5' : 'gap-2.5 px-2.5'
                  } ${sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
                  } ${
                    active
                      ? 'bg-white shadow-[0_1px_2px_rgba(24,24,24,0.08),0_8px_16px_-8px_rgba(24,24,24,0.16)]'
                      : 'text-[#4d4d4d] hover:bg-[#ececec] hover:text-[#181818]'
                  }`}
                >
                  <span className={`material-symbols-rounded shrink-0 ${group ? 'text-[16px]' : 'text-[18px]'}`}>{item.icon}</span>
                  <span className={sidebarCollapsed ? 'lg:hidden' : ''}>{item.navLabel ?? item.label}</span>
                  {badge > 0 && <NewBadge count={badge} className={sidebarCollapsed ? 'lg:absolute lg:right-0 lg:top-0' : ''} />}
                </button>
                </Fragment>
              )
            })}
          </nav>
        </div>

        {/* Bottom Store Card */}
        <div className="shrink-0 p-3 border-t border-[#e9e9e9] space-y-2.5">
          {plan && (
            <SidebarPlan
              plan={plan}
              confirming={activePlanPayment === 'confirming'}
              collapsed={sidebarCollapsed}
              onOpen={() => selectSection('settings')}
            />
          )}
          {activeStore && (
            <div
              title={activeStore.name}
              className={`flex items-center rounded-[6px] border border-[#e9e9e9] bg-white py-2 ${
                sidebarCollapsed ? 'lg:justify-center lg:px-1 px-2.5' : 'px-2.5'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {/* Drawn from the id, so a shop keeps its picture when it's renamed. */}
                <Avatar
                  name={activeStore.id}
                  variant="beam"
                  size={28}
                  square
                  colors={['#2563eb', '#60a5fa', '#fbbf24', '#f472b6', '#34d399']}
                  className="shrink-0 rounded-[3px]"
                  aria-hidden="true"
                />
                <div className={`min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                  {stores.length > 1 ? (
                    <Select
                      label="Switch shop"
                      value={activeStore.id}
                      options={stores.map((s) => ({ value: s.id, label: s.name }))}
                      onChange={switchStore}
                      className="tap w-full rounded-[3px] text-xs font-semibold"
                    />
                  ) : (
                    <p className="truncate text-xs font-semibold">{activeStore.name}</p>
                  )}
                  <p className="truncate text-[11px] text-[#626262]">{activeStore.subdomain}.shefly.store</p>
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            title="Logout"
            className="tap w-full flex items-center justify-center gap-2 rounded-[4px] border border-[#dcdcdc] bg-white hover:bg-[#f1f1f1] px-2.5 py-2 text-xs font-medium transition disabled:opacity-50"
          >
            <span className="material-symbols-rounded text-[16px]">logout</span>
            <span className={sidebarCollapsed ? 'lg:hidden' : ''}>
              {loggingOut ? 'Logging out…' : 'Logout'}
            </span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="shrink-0 z-20 bg-[#f9f9f9] border-b border-[#e9e9e9] px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label={newCount > 0 ? `Open navigation, ${newCount} new orders` : 'Open navigation'}
              className="tap relative lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-[#e9e9e9] text-neutral-700"
            >
              <span className="material-symbols-rounded text-[20px]">menu</span>
              {newCount > 0 && <NewBadge count={newCount} className="absolute -right-2 -top-1.5" />}
            </button>
            <span className="truncate text-sm font-semibold text-neutral-900 capitalize">{section}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openSearch}
              aria-label="Search products, orders and pages"
              aria-haspopup="dialog"
              className="tap inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-[#e9e9e9] text-neutral-700 lg:hidden"
            >
              <span className="material-symbols-rounded text-[20px]" aria-hidden="true">
                search
              </span>
            </button>
            {activeStore && !activeStore.is_published && (
              <button
                type="button"
                onClick={() => void setPublished(true)}
                disabled={savingStore}
                className="tap whitespace-nowrap rounded-[4px] border border-neutral-300 bg-white hover:bg-neutral-50 px-3 py-1.5 text-xs font-medium text-neutral-800 transition disabled:opacity-50"
              >
                Publish store
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (!onServices) setSection('products')
                setEditingProduct('new')
              }}
              aria-label={`Add ${noun}`}
              className="tap inline-flex items-center justify-center gap-1.5 rounded-[4px] bg-[#181818] hover:bg-[#363636] px-3 sm:px-3.5 py-1.5 text-xs font-semibold text-white transition"
            >
              <span className="material-symbols-rounded text-[16px]">add</span>
              <span className="hidden sm:inline">Add {noun}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {/* The sidebar always shows the plan; this appears only when time is nearly up or a payment is being confirmed. */}
          {plan && section !== 'settings' && (
            <div className="max-w-5xl mx-auto mb-4 empty:hidden sm:mb-6">
              <PlanCard plan={plan} payment={activePlanPayment} onlyWhenNeeded />
            </div>
          )}

          {/* HOME */}
          {section === 'home' && (
            <div className="max-w-5xl mx-auto space-y-6">
              <div className="sky overflow-hidden rounded-[10px] border border-[#e9e9e9] px-5 pb-9 pt-10 sm:px-8 sm:pb-12 sm:pt-14">
                <h1 className="break-words text-[28px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[36px]">
                  Welcome{activeStore ? `, ${activeStore.name}` : ''}
                </h1>
                <p className="mt-2.5 text-sm tracking-[-0.01em] sm:text-base">
                  Manage your products, orders, and storefront from one place.
                </p>
              </div>

              <div className="grid grid-cols-1 border-l border-t border-[#e9e9e9] sm:grid-cols-2">
                <StatCard
                  glyph="bag"
                  color="text-[#1665d8]"
                  label={`Total products${serviceCount > 0 ? ' and services' : ''}`}
                  value={products.length}
                />
                <StatCard glyph="chat" color="text-[#5fbf74]" label="Total orders" value={orders.length} />
              </div>

              {/* Setup checklist card */}
              <div className="rounded-[10px] border border-[#e9e9e9] bg-white p-4 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#181818]">Setup guide</h2>
                    <p className="text-xs text-[#626262] mt-0.5">
                      Complete these steps to start taking orders on your storefront.
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-[#e9e9e9]">
                  <div className="py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span
                        className={`material-symbols-rounded shrink-0 text-[20px] ${
                          products.length > 0 ? 'text-emerald-600' : 'text-neutral-400'
                        }`}
                      >
                        {products.length > 0 ? 'check_circle' : 'radio_button_unchecked'}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-neutral-900">Add your first product</p>
                        <p className="text-xs text-[#626262]">
                          Add physical products, digital products or services, with prices and pictures.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSection('products')
                        setEditingProduct('new')
                      }}
                      className="tap shrink-0 rounded-[4px] border border-neutral-300 bg-white hover:bg-neutral-50 px-3 py-1.5 text-xs font-medium text-neutral-800"
                    >
                      Add product
                    </button>
                  </div>

                  <div className="py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span
                        className={`material-symbols-rounded shrink-0 text-[20px] ${
                          activeStore?.is_published ? 'text-emerald-600' : 'text-neutral-400'
                        }`}
                      >
                        {activeStore?.is_published ? 'check_circle' : 'radio_button_unchecked'}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-neutral-900">Publish your storefront</p>
                        <p className="text-xs text-[#626262]">
                          Make {activeStore?.name} visible to customers.
                        </p>
                      </div>
                    </div>
                    {activeStore?.is_published ? (
                      <span className="shrink-0 text-xs font-medium text-[#626262]">Published</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void setPublished(true)}
                        disabled={savingStore}
                        className="tap shrink-0 rounded-[4px] bg-[#181818] hover:bg-[#363636] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                      >
                        Publish
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PRODUCTS */}
          {(section === 'products' || onServices) && activeStore && (
            <div className="max-w-5xl mx-auto space-y-4">
              <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[#181818]">{onServices ? 'Services' : 'Products'}</h1>
                <button
                  type="button"
                  onClick={() => setEditingProduct('new')}
                  className="tap rounded-[4px] bg-[#181818] hover:bg-[#363636] px-4 py-2 text-xs font-semibold text-white"
                >
                  Add {noun}
                </button>
              </div>

              {searchFilter}
              {search && filteredProducts.length === 0 ? (
                <p className="rounded-[10px] border border-[#e9e9e9] bg-white px-4 py-12 text-center text-sm text-[#626262]">
                  No {noun}s match this search.
                </p>
              ) : filteredProducts.length === 0 ? (
                <div className="rounded-[10px] border border-[#e9e9e9] bg-white px-4 py-12 text-center">
                  <span className="material-symbols-rounded text-[40px] text-neutral-400">{onServices ? 'design_services' : 'sell'}</span>
                  <h2 className="mt-3 text-lg font-semibold tracking-[-0.02em] text-neutral-900">Add your {noun}s</h2>
                  <p className="mt-1 text-xs text-[#626262]">
                    {onServices
                      ? 'Offer something you do, like hair making or repairs. Customers order it, then agree a time with you.'
                      : 'Start by adding a physical or digital product to your storefront.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setEditingProduct('new')}
                    className="tap mt-5 rounded-[4px] bg-[#181818] hover:bg-[#363636] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Add {noun}
                  </button>
                </div>
              ) : (
                <div className="rounded-[10px] border border-[#e9e9e9] bg-white overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-neutral-50 border-b border-[#e9e9e9] text-[#626262] font-semibold">
                      <tr>
                        <th className="px-3 sm:px-4 py-3">{onServices ? 'Service' : 'Product'}</th>
                        <th className="px-3 sm:px-4 py-3">Status</th>
                        <th className="hidden px-3 sm:px-4 py-3 sm:table-cell">Type</th>
                        <th className="px-3 sm:px-4 py-3">Price</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e9e9e9]">
                      {filteredProducts.map((item) => (
                        <tr
                          key={item.id}
                          onClick={() => setEditingProduct(item)}
                          className="hover:bg-neutral-50 cursor-pointer transition-colors"
                        >
                          <td className="px-3 sm:px-4 py-3 font-semibold text-neutral-900 flex items-center gap-3">
                            <span className="h-9 w-9 rounded-[4px] border border-[#e9e9e9] bg-neutral-100 overflow-hidden flex items-center justify-center shrink-0">
                              {item.images[0] ? (
                                <SkeletonImage src={item.images[0].url} alt={item.name} className="h-full w-full" />
                              ) : (
                                <span className="material-symbols-rounded text-[18px] text-neutral-400">
                                  image
                                </span>
                              )}
                            </span>
                            <span className="min-w-0 break-words [overflow-wrap:anywhere]">{item.name}</span>
                          </td>
                          <td className="px-3 sm:px-4 py-3">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                item.is_active
                                  ? 'bg-[#cdfee1] text-[#0c5132]'
                                  : 'bg-neutral-100 text-neutral-600'
                              }`}
                            >
                              {item.is_active ? 'Active' : 'Draft'}
                            </span>
                            {!item.in_stock && (
                              <span className="ml-1 inline-flex whitespace-nowrap rounded-full bg-neutral-200 px-2.5 py-0.5 text-[11px] font-semibold text-neutral-700">
                                Sold out
                              </span>
                            )}
                          </td>
                          <td className="hidden px-3 sm:px-4 py-3 capitalize text-neutral-600 sm:table-cell">{item.type}</td>
                          <td className="px-3 sm:px-4 py-3 font-medium text-neutral-900">
                            {formatMoney(item.price_kobo, item.currency)}
                            {item.currency !== activeStore.currency && (
                              <p className={`mt-0.5 text-[11px] font-medium ${item.shop_price_kobo == null ? 'text-amber-800' : 'text-[#626262]'}`}>
                                {item.shop_price_kobo == null
                                  ? `Hidden: needs a ${CURRENCY_NAME[activeStore.currency]} price`
                                  : `${formatMoney(item.shop_price_kobo, activeStore.currency)} in your shop`}
                              </p>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ORDERS */}
          {section === 'orders' && (
            <div className="max-w-5xl mx-auto space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[#181818]">Orders</h1>
                <div className="inline-flex rounded-[4px] border border-[#e9e9e9] bg-white p-0.5" role="group" aria-label="Show orders">
                  {[false, true].map((archived) => (
                    <button
                      key={String(archived)}
                      type="button"
                      aria-pressed={showArchived === archived}
                      onClick={() => {
                        setShowArchived(archived)
                        setConfirmArchiveId(null)
                      }}
                      className={`tap rounded-[3px] px-3 py-1 text-xs font-semibold ${
                        showArchived === archived ? 'bg-[#181818] text-white' : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      {archived ? 'Archived' : 'Active'} ({orders.filter((o) => (o.archived_at !== null) === archived).length})
                    </button>
                  ))}
                </div>
              </div>
              {searchFilter}
              {search && filteredOrders.length === 0 ? (
                <p className="rounded-[10px] border border-[#e9e9e9] bg-white px-4 py-12 text-center text-sm text-[#626262]">
                  No {showArchived ? 'archived' : 'active'} orders match this search.
                </p>
              ) : filteredOrders.length === 0 ? (
                <div className="rounded-[10px] border border-[#e9e9e9] bg-white px-4 py-12 text-center">
                  <span className="material-symbols-rounded text-[40px] text-neutral-400">
                    shopping_bag
                  </span>
                  <h2 className="mt-3 text-lg font-semibold tracking-[-0.02em] text-neutral-900">
                    {showArchived ? 'No archived orders' : 'Your orders will show here'}
                  </h2>
                  <p className="mt-1 text-xs text-[#626262]">
                    {showArchived
                      ? 'Orders you archive are kept here and can be restored at any time.'
                      : 'Once customers place orders on your storefront, you can manage them here.'}
                  </p>
                </div>
              ) : (
                <>
                <ul className="space-y-3 md:hidden">
                  {filteredOrders.map((order) => (
                    <li key={order.id} className="rounded-[10px] border border-[#e9e9e9] bg-white p-4 text-xs">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <button
                            type="button"
                            aria-haspopup="dialog"
                            onClick={() => setViewingOrderId(order.id)}
                            className="tap block text-left"
                          >
                            <span className="block text-sm font-semibold text-[#1665d8]">#{order.reference}</span>
                            <span className="mt-0.5 block break-words text-neutral-600">{order.customer_name}</span>
                          </button>
                          {renderPaid(order)}
                        </div>
                        <p className="shrink-0 text-sm font-semibold text-neutral-900">{formatMoney(order.total_kobo, order.currency)}</p>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        {renderStatus(order)}
                        {renderArchive(order)}
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="hidden rounded-[10px] border border-[#e9e9e9] bg-white overflow-x-auto md:block">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-neutral-50 border-b border-[#e9e9e9] text-[#626262] font-semibold">
                      <tr>
                        <th className="px-4 py-3">Order</th>
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">Total</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">
                          <span className="sr-only">Actions</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e9e9e9]">
                      {filteredOrders.map((order) => (
                        <tr key={order.id} className="hover:bg-neutral-50">
                          <td className="px-4 py-3 font-semibold">
                            <button
                              type="button"
                              aria-haspopup="dialog"
                              onClick={() => setViewingOrderId(order.id)}
                              className="tap text-[#1665d8] hover:underline"
                            >
                              #{order.reference}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-neutral-700">{order.customer_name}</td>
                          <td className="px-4 py-3 font-medium text-neutral-900">
                            {formatMoney(order.total_kobo, order.currency)}
                            {renderPaid(order)}
                          </td>
                          <td className="px-4 py-3">
                            {renderStatus(order)}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            {renderArchive(order)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                </>
              )}
            </div>
          )}

          {/* STOREFRONT */}
          {section === 'storefront' && activeStore && (
            <div className="max-w-5xl mx-auto space-y-4">
              <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[#181818]">Online Store</h1>
              <section
                aria-labelledby="store-design"
                className="flex flex-col gap-3 rounded-[10px] border border-[#e9e9e9] bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6"
              >
                <div className="min-w-0">
                  <h2 id="store-design" className="text-base font-semibold tracking-[-0.02em]">
                    Store design
                  </h2>
                  <p className="mt-0.5 text-xs text-[#626262]">
                    Template: {TEMPLATES.find((t) => t.id === activeStore.design?.template)?.name ?? 'Classic'}. Pick a
                    template, add sections, and preview your store on desktop and mobile.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDesigning(true)}
                  className="tap shrink-0 rounded-[4px] bg-[#181818] px-4 py-2 text-xs font-semibold text-white hover:bg-[#363636]"
                >
                  Customize store
                </button>
              </section>
              <div className="rounded-[10px] border border-[#e9e9e9] bg-white p-4 sm:p-6 space-y-4">
                <div>
                  <p className="text-xs font-semibold text-neutral-800">Storefront URL</p>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
                    <a
                      href={storefrontUrl}
                      target="_blank"
                      rel="noopener"
                      className="min-w-0 break-all py-2 text-sm font-medium text-[#1665d8] hover:underline"
                    >
                      {storefrontUrl.replace(/^https?:\/\//, '')}
                    </a>
                    <a
                      href={storefrontUrl}
                      target="_blank"
                      rel="noopener"
                      className="tap inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[4px] bg-[#181818] hover:bg-[#363636] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Launch store
                      <span className="material-symbols-rounded text-[16px]" aria-hidden="true">
                        open_in_new
                      </span>
                    </a>
                  </div>
                  {!activeStore.is_published && (
                    <p className="mt-1 text-xs text-[#626262]">Customers can open this once you publish your storefront.</p>
                  )}
                </div>

                <div className="flex items-start justify-between gap-3 border-t border-[#e9e9e9] pt-4">
                  <div className="min-w-0 space-y-4">
                    <div>
                      <p className="text-xs font-semibold text-neutral-800">Store name</p>
                      <p className="mt-1 break-words text-sm text-neutral-900">{activeStore.name}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-neutral-800">Contact phone number</p>
                      <p className={`mt-1 text-sm ${savedPhone ? 'text-neutral-900' : 'text-[#626262]'}`}>
                        {savedPhone || 'Not added yet'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-neutral-800">Logo</p>
                      {activeStore.logo_url ? (
                        <img
                          key={activeStore.logo_url}
                          src={activeStore.logo_url}
                          alt="Logo didn't load. Check the link."
                          className="mt-1 h-10 max-w-[200px] object-contain object-left text-xs text-red-700"
                        />
                      ) : (
                        <p className="mt-1 text-sm text-[#626262]">Not added yet</p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={openDetailsEditor}
                    aria-label="Edit store details"
                    className="tap shrink-0 rounded-[4px] border border-neutral-300 bg-white hover:bg-neutral-50 px-3 py-1.5 text-xs font-semibold text-neutral-800"
                  >
                    Edit
                  </button>
                </div>
              </div>
            </div>
          )}

          {section === 'reports' && activeStore && (
            <ReportsPage
              key={activeStore.id}
              storeId={activeStore.id}
              currency={activeStore.currency}
              allowed={plan?.reports !== false}
              onUpgrade={() => selectSection('settings')}
            />
          )}

          {section === 'analytics' && activeStore && <AnalyticsPage key={activeStore.id} storeId={activeStore.id} />}

          {/* PAYMENT OPTIONS */}
          {section === 'payments' && activeStore && (
            <PaymentOptions
              key={activeStore.id}
              store={activeStore}
              priced={{
                NGN: products.filter((p) => p.currency === 'NGN').length,
                USDC: products.filter((p) => p.currency === 'USDC').length,
              }}
              onSaved={(saved) => setStores((prev) => prev.map((s) => (s.id === saved.id ? saved : s)))}
            />
          )}

          {/* SETTINGS */}
          {section === 'settings' && (
            <div className="max-w-5xl mx-auto space-y-4">
              <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[#181818]">Settings</h1>
              {plan && <PlanCard plan={plan} payment={activePlanPayment} />}
              <div className="rounded-[10px] border border-[#e9e9e9] bg-white p-4 sm:p-6 space-y-4">
                <div>
                  <p className="text-xs font-semibold text-[#626262]">Account email</p>
                  <p className="mt-1 text-sm font-medium text-neutral-900">{userEmail || 'Signed in'}</p>
                </div>
                <div className="pt-2 border-t border-[#e9e9e9]">
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="tap rounded-[4px] border border-neutral-300 bg-white hover:bg-neutral-50 px-4 py-2 text-xs font-semibold text-neutral-800"
                  >
                    {loggingOut ? 'Logging out…' : 'Log out of Shefly'}
                  </button>
                </div>
              </div>

              {activeStore && (
                <DomainSettings
                  key={activeStore.id}
                  storeId={activeStore.id}
                  allowed={plan?.customDomain !== false}
                  onActiveUrl={(url) => setCustomDomain({ storeId: activeStore.id, url })}
                />
              )}

              {activeStore && (
                <section aria-labelledby="danger-zone" className="rounded-[10px] border border-red-200 bg-white p-4 sm:p-6">
                  <h2 id="danger-zone" className="text-base font-semibold tracking-[-0.02em] text-red-700">
                    Danger zone
                  </h2>
                  <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-neutral-900">Unpublish store</p>
                      <p className="mt-0.5 break-words text-xs text-[#626262]">
                        {activeStore.is_published
                          ? `Customers won't be able to open ${activeStore.name} or place orders until you publish it again.`
                          : `${activeStore.name} isn't published, so customers can't open it.`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setConfirmUnpublish(true)}
                      disabled={!activeStore.is_published}
                      className="tap shrink-0 self-start sm:self-auto rounded-[4px] bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-semibold text-white transition disabled:opacity-50 disabled:hover:bg-red-600"
                    >
                      Unpublish store
                    </button>
                  </div>
                </section>
              )}
            </div>
          )}
        </main>
        </div>
      </div>

      {designing && activeStore && (
        <StoreDesigner
          key={activeStore.id}
          store={activeStore}
          products={products}
          templates={plan?.templates ?? null}
          onSaved={(saved) => setStores((prev) => prev.map((s) => (s.id === saved.id ? saved : s)))}
          onClose={() => setDesigning(false)}
        />
      )}

      <DashboardSearch
        open={searching}
        onOpenChange={setSearching}
        products={products}
        orders={orders}
        pages={searchPages}
        onProduct={setEditingProduct}
        onOrder={(order) => setViewingOrderId(order.id)}
        onShowAll={showAllFound}
      />

      {/* Add / edit product */}
      <Dialog.Root
        open={editingProduct !== null && activeStore !== null}
        onOpenChange={(open) => {
          if (!open) setEditingProduct(null)
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
          <Dialog.Content
            aria-describedby={undefined}
            onInteractOutside={ignoreToasts}
            className="slide-over fixed inset-y-0 right-0 z-50 w-full max-w-xl overflow-y-auto bg-[#f9f9f9] text-[#181818] shadow-2xl focus:outline-none"
          >
            {activeStore && (
              <ProductEditor
                storeId={activeStore.id}
                currency={activeStore.currency}
                product={editingProduct === 'new' ? null : editingProduct}
                newType={onServices ? 'service' : 'physical'}
                isFirstProduct={products.length === 0}
                maxImages={plan?.images ?? 5}
                onClose={() => setEditingProduct(null)}
                onSaved={(saved, created) => {
                  setProducts((prev) =>
                    created ? [saved, ...prev] : prev.map((p) => (p.id === saved.id ? saved : p)),
                  )
                  // Stay closed if the panel was closed while this was saving.
                  setEditingProduct((prev) => (prev === null ? null : saved))
                }}
                onDeleted={(deletedId) => {
                  setProducts((prev) => prev.filter((p) => p.id !== deletedId))
                  setEditingProduct(null)
                }}
              />
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Order details */}
      <Dialog.Root open={!!viewingOrder} onOpenChange={(open) => !open && setViewingOrderId(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
          <Dialog.Content
            aria-describedby={undefined}
            onInteractOutside={ignoreToasts}
            className="slide-over fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto bg-[#f9f9f9] text-[#181818] shadow-2xl focus:outline-none"
          >
            {activeStore && viewingOrder && (
              <OrderDetails
                key={viewingOrder.id}
                storeId={activeStore.id}
                order={viewingOrder}
                paid={renderPaid(viewingOrder)}
              />
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {archivingOrder && (
        <ConfirmDialog
          open
          title={`Archive order #${archivingOrder.reference}?`}
          confirmLabel={archivingId ? 'Archiving…' : 'Archive'}
          busy={archivingId !== null}
          onConfirm={() => void handleArchiveOrder(archivingOrder.id, true)}
          onCancel={() => setConfirmArchiveId(null)}
        >
          It moves to Archived, where you can restore it at any time.
        </ConfirmDialog>
      )}

      {/* Confirm unpublish */}
      <Dialog.Root open={confirmUnpublish} onOpenChange={setConfirmUnpublish}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
          <Dialog.Content
            role="alertdialog"
            onInteractOutside={ignoreToasts}
            className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[10px] bg-white p-5 sm:p-6 text-[#181818] shadow-2xl focus:outline-none"
          >
            <Dialog.Title className="break-words text-lg font-semibold tracking-[-0.02em]">Unpublish {activeStore?.name}?</Dialog.Title>
            <Dialog.Description className="mt-2 text-sm text-neutral-600">
              Customers won&apos;t be able to open your storefront or place orders. Your products and orders are kept, and
              you can publish again at any time.
            </Dialog.Description>
            <div className="mt-5 flex justify-end gap-2">
              <Dialog.Close className="tap rounded-[4px] border border-neutral-300 bg-white hover:bg-neutral-50 px-4 py-2 text-xs font-semibold text-neutral-800">
                Cancel
              </Dialog.Close>
              <button
                type="button"
                onClick={() => void setPublished(false)}
                disabled={savingStore}
                className="tap rounded-[4px] bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {savingStore ? 'Unpublishing…' : 'Yes, unpublish'}
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Edit store details */}
      <Dialog.Root open={editingDetails} onOpenChange={setEditingDetails}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
          <Dialog.Content
            aria-describedby={undefined}
            onInteractOutside={ignoreToasts}
            className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[10px] bg-white p-5 sm:p-6 text-[#181818] shadow-2xl focus:outline-none"
          >
            <Dialog.Title className="text-lg font-semibold tracking-[-0.02em]">Edit store details</Dialog.Title>
            <form onSubmit={handleSaveDetails} className="mt-4">
              <label htmlFor="store-name-edit" className="block text-xs font-semibold text-neutral-800 mb-1.5">
                Store name
              </label>
              <input
                id="store-name-edit"
                type="text"
                required
                maxLength={80}
                value={storeNameInput}
                onChange={(e) => setStoreNameInput(e.target.value)}
                className="w-full rounded-[4px] border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
              />
              <label htmlFor="store-phone-edit" className="mt-4 block text-xs font-semibold text-neutral-800 mb-1.5">
                Contact phone number
              </label>
              <PhoneInput
                id="store-phone-edit"
                value={storePhoneInput}
                onChange={setStorePhoneInput}
                className="tap w-full rounded-[4px] border border-neutral-300 px-3 py-2 focus-within:border-neutral-900"
              />
              <label htmlFor="store-logo-edit" className="mt-4 block text-xs font-semibold text-neutral-800 mb-1.5">
                Logo link (optional)
              </label>
              <input
                id="store-logo-edit"
                type="url"
                maxLength={2000}
                value={storeLogoInput}
                onChange={(e) => setStoreLogoInput(e.target.value)}
                placeholder="https://example.com/logo.png"
                aria-describedby="store-logo-hint"
                className="w-full rounded-[4px] border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
              />
              <p id="store-logo-hint" className="mt-1.5 text-xs text-[#626262]">
                A direct link to an image, starting with https://. Leave it empty for no logo.
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <Dialog.Close className="tap rounded-[4px] border border-neutral-300 bg-white hover:bg-neutral-50 px-4 py-2 text-xs font-semibold text-neutral-800">
                  Cancel
                </Dialog.Close>
                <button
                  type="submit"
                  disabled={savingStore}
                  className="tap rounded-[4px] bg-[#181818] hover:bg-[#363636] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {savingStore ? 'Saving…' : 'Save'}
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  )
}

/** One number on the home page, lifted out of its ruled frame. */
function StatCard({ glyph, color, label, value }: { glyph: GlyphName; color: string; label: string; value: number }) {
  return (
    <div className="border-b border-r border-[#e9e9e9] p-1.5">
      <div className="flex h-full items-end justify-between gap-4 rounded-[10px] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,24,0.06),0_16px_28px_-14px_rgba(24,24,24,0.16)]">
        <div>
          <p className="text-[13px] text-[#626262]">{label}</p>
          <p className="mt-4 text-[40px] font-medium leading-none tracking-[-0.03em]">{value}</p>
        </div>
        <PixelGlyph name={glyph} className={`h-9 w-9 self-start ${color}`} />
      </div>
    </div>
  )
}

/** How many orders are new, such as "+3". */
function NewBadge({ count, className = '' }: { count: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`shrink-0 rounded-full bg-[#1665d8] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white ${className}`}
    >
      +{Math.min(count, 99)}
    </span>
  )
}
