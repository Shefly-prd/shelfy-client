import * as Dialog from '@radix-ui/react-dialog'
import { ReactNode, useEffect, useId, useMemo, useRef, useState } from 'react'
import { ProductItem, saveStoreDesign, StoreSummary, uploadDesignImage } from '../lib/api'
import { compressImage } from '../lib/compressImage'
import {
  buildTemplate,
  cleanDesign,
  CornerId,
  CORNERS,
  FontId,
  FONTS,
  MAX_FOOTER_LINKS,
  newSection,
  restyle,
  sameDesign,
  Section,
  SECTION_INFO,
  SectionType,
  StoreDesign,
  TEMPLATES,
  Theme,
  themeStyle,
} from '../lib/design'
import { applyEdit } from '../lib/designEdit'
import { displayStoreName } from '../lib/storeName'
import { ignoreToasts, toast } from '../lib/toast'
import type { PreviewData, PreviewMessage } from '../pages/DesignPreviewPage'
import { ConfirmDialog } from './ConfirmDialog'
import type { Target } from './storefront/edit'
import { Switch } from './Switch'
import { DASHBOARD_BUTTON } from './ui'

const FIELD =
  'tap w-full rounded-[4px] border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none'
const LABEL = 'mb-1.5 block text-xs font-semibold text-neutral-800'
const SMALL_BUTTON =
  'tap inline-flex items-center justify-center gap-1 rounded-[4px] border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-800 transition hover:bg-neutral-50 disabled:opacity-50'

type Device = 'desktop' | 'mobile'
/** What can't be done by clicking on the page itself opens in a side panel. */
type Panel = { kind: 'templates' } | { kind: 'style' } | { kind: 'add'; index: number } | { kind: 'settings'; id: string }

interface StoreDesignerProps {
  store: StoreSummary
  products: ProductItem[]
  /** Ids of the templates in the shop's plan. Null = all of them. */
  templates: string[] | null
  onSaved: (store: StoreSummary) => void
  onClose: () => void
}

/** Full-screen store editor: the seller edits on the shop page itself. Shoppers see nothing until Save. */
export function StoreDesigner({ store, products, templates, onSaved, onClose }: StoreDesignerProps) {
  const saved = useMemo(() => store.design || buildTemplate('classic', store.name), [store])
  const [design, setDesign] = useState<StoreDesign>(saved)
  // First-timers start by picking a template.
  const [panel, setPanel] = useState<Panel | null>(store.design ? null : { kind: 'templates' })
  const [show, setShow] = useState<{ id: string } | null>(null)
  const [device, setDevice] = useState<Device>(() => (window.innerWidth < 1024 ? 'mobile' : 'desktop'))
  const [saving, setSaving] = useState(false)
  const [uploads, setUploads] = useState(0)
  const [confirmClose, setConfirmClose] = useState(false)
  const [pendingTemplate, setPendingTemplate] = useState<string | null>(null)
  const dirty = useMemo(() => !sameDesign(design, saved), [design, saved])

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const preview = useMemo<PreviewData>(
    () => ({
      store: {
        branding: (store.plan?.id ?? 'trial') === 'trial', // same rule as the API
        subdomain: store.subdomain,
        name: store.name,
        description: store.description,
        logo_url: store.logo_url,
        whatsapp_number: store.whatsapp_number,
        currency: store.currency,
        payment_network: null,
      },
      products: products.flatMap((p) => {
        const price = p.currency === store.currency ? p.price_kobo : p.shop_price_kobo
        return p.is_active && price != null ? [{ ...p, price_kobo: price }] : []
      }),
      design,
    }),
    [store, products, design],
  )

  const updateSection = (id: string, values: Partial<Section>) =>
    setDesign((prev) => ({ ...prev, sections: prev.sections.map((s) => (s.id === id ? { ...s, ...values } : s)) }))

  const addSection = (type: SectionType, index: number) => {
    const section = newSection(type)
    setDesign((prev) => ({ ...prev, sections: [...prev.sections.slice(0, index), section, ...prev.sections.slice(index)] }))
    setPanel(null)
    setShow({ id: section.id })
  }

  const chooseTemplate = (id: string) => {
    // Only ask when there is something of the seller's to lose.
    if (sameDesign(design, buildTemplate(design.template, store.name))) setDesign(buildTemplate(id, store.name))
    else setPendingTemplate(id)
  }

  const requestClose = () => (dirty || uploads > 0 ? setConfirmClose(true) : onClose())

  const upload = async (at: Target, file: File) => {
    setUploads((n) => n + 1)
    try {
      const key = await uploadDesignImage(store.id, await compressImage(file))
      setDesign((prev) => applyEdit(prev, { do: 'set', at, value: key }))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "The picture couldn't be uploaded.")
    } finally {
      setUploads((n) => n - 1)
    }
  }

  const onPreviewMessage = (message: PreviewMessage) => {
    if (message.type === 'shefly-preview-edit') {
      const change = message.edit
      setDesign((prev) => applyEdit(prev, change))
      if (change.do === 'move') setShow({ id: change.id })
      if (change.do === 'remove') setPanel(null)
    }
    if (message.type === 'shefly-preview-image') void upload(message.at, message.file)
    if (message.type === 'shefly-preview-settings') setPanel({ kind: 'settings', id: message.id })
    if (message.type === 'shefly-preview-add') setPanel({ kind: 'add', index: message.index })
  }

  const save = async () => {
    const clean = cleanDesign(design)
    const badSection = clean.sections.find((s) => s.button_url && !validLink(s.button_url))
    if (badSection) {
      setPanel({ kind: 'settings', id: badSection.id })
      toast.error(`Check the button link in ${SECTION_INFO[badSection.type].label}. It should look like https://example.com.`)
      return
    }
    if (clean.footer.links.some((l) => !l.label || !validLink(l.url))) {
      setPanel({ kind: 'settings', id: 'footer' })
      toast.error('Each footer link needs a name and an address like https://instagram.com/yourshop.')
      return
    }
    setSaving(true)
    try {
      const res = await saveStoreDesign(store.id, clean)
      onSaved(res.store)
      toast.success(res.store.is_published ? 'Saved. Your store has its new look.' : 'Saved. Publish your store to show it to customers.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save your design.')
    } finally {
      setSaving(false)
    }
  }

  const togglePanel = (kind: 'templates' | 'style') => setPanel((prev) => (prev?.kind === kind ? null : { kind }))
  const section = panel?.kind === 'settings' ? design.sections.find((s) => s.id === panel.id) : undefined

  return (
    <Dialog.Root open onOpenChange={(open) => !open && requestClose()}>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          onInteractOutside={ignoreToasts}
          className="fixed inset-0 z-40 flex flex-col bg-[#ececec] text-[#181818] focus:outline-none"
        >
          <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#e9e9e9] bg-white px-2 sm:px-4">
            <div className="flex min-w-0 items-center gap-2 lg:flex-1">
              <button
                type="button"
                onClick={requestClose}
                aria-label="Close the editor"
                className="tap inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-[#e9e9e9] text-neutral-700 hover:bg-neutral-50"
              >
                <Icon name="close" />
              </button>
              <Dialog.Title className="sr-only truncate text-base font-semibold tracking-[-0.02em] lg:not-sr-only">Customize store</Dialog.Title>
              {dirty && <span className="hidden shrink-0 text-xs text-[#626262] lg:inline">Not saved yet</span>}
            </div>
            <Choice
              label="Preview size"
              value={device}
              options={[
                { value: 'desktop', label: 'Desktop', icon: 'desktop_windows' },
                { value: 'mobile', label: 'Mobile', icon: 'smartphone' },
              ]}
              compact
              onChange={setDevice}
            />
            <div className="flex shrink-0 items-center justify-end gap-1.5 sm:gap-2 lg:flex-1">
              <PanelButton icon="dashboard_customize" label="Templates" active={panel?.kind === 'templates'} onClick={() => togglePanel('templates')} />
              <PanelButton icon="palette" label="Style" active={panel?.kind === 'style'} onClick={() => togglePanel('style')} />
              <button
                type="button"
                onClick={() => void save()}
                disabled={saving || uploads > 0 || (!dirty && !!store.design)}
                className={`${DASHBOARD_BUTTON} tap px-4 py-2 text-xs`}
              >
                {saving ? 'Saving…' : uploads > 0 ? 'Uploading…' : 'Save'}
              </button>
            </div>
          </header>

          <div className="relative flex min-h-0 flex-1">
            <div className="flex min-w-0 flex-1 p-2 sm:p-4">
              <Preview
                data={preview}
                device={device}
                show={show}
                address={store.url.replace(/^https?:\/\//, '')}
                onMessage={onPreviewMessage}
              />
            </div>

            {panel?.kind === 'templates' && (
              <SidePanel title="Templates" onClose={() => setPanel(null)}>
                <Templates
                  current={design.template}
                  // The shop's own template stays available, whatever the plan.
                  allowed={(id) => !templates || templates.includes(id) || id === store.design?.template}
                  onChoose={chooseTemplate}
                />
              </SidePanel>
            )}
            {panel?.kind === 'style' && (
              <SidePanel title="Style" onClose={() => setPanel(null)}>
                <StyleForm theme={design.theme} onChange={(theme) => setDesign((prev) => ({ ...prev, theme }))} />
              </SidePanel>
            )}
            {panel?.kind === 'add' && (
              <SidePanel title="Add a section" onClose={() => setPanel(null)}>
                <SectionTypes onChoose={(type) => addSection(type, panel.index)} />
              </SidePanel>
            )}
            {section && (
              <SidePanel title={SECTION_INFO[section.type].label} onClose={() => setPanel(null)}>
                <SectionSettings section={section} onChange={(values) => updateSection(section.id, values)} />
              </SidePanel>
            )}
            {panel?.kind === 'settings' && panel.id === 'footer' && (
              <SidePanel title="Footer links" onClose={() => setPanel(null)}>
                <FooterForm
                  footer={design.footer}
                  onChange={(change) => setDesign((prev) => ({ ...prev, footer: change(prev.footer) }))}
                />
              </SidePanel>
            )}
          </div>

          <ConfirmDialog
            open={confirmClose}
            title="Leave without saving?"
            confirmLabel="Discard changes"
            cancelLabel="Keep editing"
            danger
            onConfirm={onClose}
            onCancel={() => setConfirmClose(false)}
          >
            Your changes to this design will be lost.
          </ConfirmDialog>

          <TemplateDialog
            name={TEMPLATES.find((t) => t.id === pendingTemplate)?.name}
            onCancel={() => setPendingTemplate(null)}
            onChoose={(keep) => {
              if (pendingTemplate) {
                setDesign((prev) => (keep ? restyle(prev, pendingTemplate, store.name) : buildTemplate(pendingTemplate, store.name)))
              }
              setPendingTemplate(null)
            }}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

const validLink = (url: string) => {
  try {
    const { protocol, hostname } = new URL(url)
    return protocol === 'https:' && hostname.includes('.')
  } catch {
    return false
  }
}

// --- the page being edited ---------------------------------------------------------

const DEVICE_SIZE: Record<Device, { width: number; height: number | null; bar: number }> = {
  desktop: { width: 1280, height: null, bar: 76 },
  mobile: { width: 390, height: 760, bar: 48 },
}

/** The shop in a browser window, at its real width and shrunk to fit the space. */
function Preview({
  data,
  device,
  show,
  address,
  onMessage,
}: {
  data: PreviewData
  device: Device
  show: { id: string } | null
  address: string
  onMessage: (message: PreviewMessage) => void
}) {
  const boxRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLIFrameElement>(null)
  const [box, setBox] = useState({ width: 0, height: 0 })
  // Counts loads, so a page that reloads gets its data again.
  const [loads, setLoads] = useState(0)
  const onMessageRef = useRef(onMessage)
  onMessageRef.current = onMessage

  useEffect(() => {
    const element = boxRef.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setBox({ width: entry.contentRect.width, height: entry.contentRect.height }))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const listen = (event: MessageEvent<PreviewMessage>) => {
      if (event.origin !== window.location.origin || event.source !== frameRef.current?.contentWindow) return
      if (event.data?.type === 'shefly-preview-ready') setLoads((n) => n + 1)
      else if (event.data?.type) onMessageRef.current(event.data)
    }
    window.addEventListener('message', listen)
    return () => window.removeEventListener('message', listen)
  }, [])

  const send = (message: PreviewMessage) => frameRef.current?.contentWindow?.postMessage(message, window.location.origin)

  useEffect(() => {
    if (loads) send({ type: 'shefly-preview-data', data })
  }, [loads, data])

  useEffect(() => {
    if (show) send({ type: 'shefly-preview-show', id: show.id })
  }, [show])

  const size = DEVICE_SIZE[device]
  const room = Math.max(0, box.height - size.bar - 2)
  const scale = Math.min(1, Math.max(0, box.width - 2) / size.width)
  const height = scale ? Math.min(size.height ?? Infinity, room / scale) : 0
  const name = displayStoreName(data.store.name)

  return (
    <div ref={boxRef} className="min-h-0 min-w-0 flex-1 overflow-hidden">
      <div
        style={{ width: size.width * scale + 2 }}
        className={`mx-auto overflow-hidden border border-neutral-400 bg-white shadow-lg ${device === 'mobile' ? 'rounded-[28px]' : 'rounded-[6px]'}`}
      >
        <div aria-hidden="true" style={{ height: size.bar }} className="flex select-none flex-col bg-[#dee1e6] text-xs text-neutral-700">
          {device === 'desktop' && (
            <div className="flex h-9 items-end gap-4 px-3">
              <span className="flex gap-1.5 pb-3">
                <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
                <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
                <span className="h-3 w-3 rounded-full bg-[#28c840]" />
              </span>
              <span className="flex h-7 w-56 max-w-[60%] items-center gap-2 rounded-t-[10px] bg-white px-3">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-[#181818] text-[10px] font-bold text-white">
                  {name[0]}
                </span>
                <span className="truncate">{name}</span>
              </span>
            </div>
          )}
          <div className={`flex flex-1 items-center gap-3 border-b border-[#e9e9e9] bg-white ${device === 'mobile' ? 'px-5' : 'px-3'}`}>
            {device === 'desktop' && (
              <span className="flex gap-2 text-[#626262]">
                <Icon name="arrow_back" />
                <Icon name="arrow_forward" />
                <Icon name="refresh" />
              </span>
            )}
            <span className="flex h-7 min-w-0 flex-1 items-center gap-1.5 rounded-full bg-[#eef0f3] px-3">
              <span className="material-symbols-rounded text-[14px]">lock</span>
              <span className="truncate">{address}</span>
            </span>
            <Icon name="more_vert" />
          </div>
        </div>
        <div style={{ height: height * scale }} className="overflow-hidden">
          <iframe
            ref={frameRef}
            src="/design-preview"
            title="Your store. Click any text, picture or section to edit it."
            style={{ width: size.width, height, transform: `scale(${scale})`, transformOrigin: 'top left' }}
            className="block border-0"
          />
        </div>
      </div>
    </div>
  )
}

// --- side panels -------------------------------------------------------------------

function PanelButton({ icon, label, active, onClick }: { icon: string; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={active}
      onClick={onClick}
      className={`tap inline-flex items-center justify-center gap-1.5 rounded-[4px] border px-2.5 py-2 text-xs font-semibold ${
        active ? 'border-[#181818] bg-neutral-100' : 'border-neutral-300 bg-white hover:bg-neutral-50'
      }`}
    >
      <Icon name={icon} />
      <span className="hidden md:inline">{label}</span>
    </button>
  )
}

function SidePanel({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <aside
      aria-label={title}
      className="absolute inset-y-0 right-0 z-10 flex w-full max-w-[340px] flex-col border-l border-[#e9e9e9] bg-white shadow-xl lg:static lg:shrink-0 lg:shadow-none"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-[#e9e9e9] py-1.5 pl-4 pr-2">
        <h2 className="text-base font-semibold tracking-[-0.02em]">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={`Close ${title}`}
          className="tap inline-flex h-9 w-9 items-center justify-center rounded-[4px] text-neutral-600 hover:bg-neutral-100"
        >
          <Icon name="close" />
        </button>
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">{children}</div>
    </aside>
  )
}

function SectionTypes({ onChoose }: { onChoose: (type: SectionType) => void }) {
  return (
    <ul className="space-y-1">
      {(Object.keys(SECTION_INFO) as SectionType[])
        .filter((type) => type !== 'products') // every shop already has it, once
        .map((type) => (
          <li key={type}>
            <button
              type="button"
              onClick={() => onChoose(type)}
              className="tap flex w-full items-center gap-3 rounded-[4px] px-2 py-2.5 text-left hover:bg-neutral-100"
            >
              <Icon name={SECTION_INFO[type].icon} className="shrink-0 text-[#626262]" />
              <span>
                <span className="block text-xs font-semibold">{SECTION_INFO[type].label}</span>
                <span className="block text-xs text-[#626262]">{SECTION_INFO[type].about}</span>
              </span>
            </button>
          </li>
        ))}
    </ul>
  )
}

function SectionSettings({ section, onChange }: { section: Section; onChange: (values: Partial<Section>) => void }) {
  const info = SECTION_INFO[section.type]
  return (
    <>
      {info.layouts && (
        <div>
          <p className={LABEL}>Layout</p>
          <Choice label="Layout" value={section.layout} options={info.layouts} onChange={(layout) => onChange({ layout })} />
        </div>
      )}
      {info.link && (
        <div>
          <TextInput
            label="Button link (optional)"
            value={section.button_url}
            max={500}
            placeholder="https://"
            onChange={(button_url) => onChange({ button_url })}
          />
          <p className="mt-1.5 text-xs text-[#626262]">Leave it empty and the button goes to your products.</p>
        </div>
      )}
    </>
  )
}

function Templates({ current, allowed, onChoose }: { current: string; allowed: (id: string) => boolean; onChoose: (id: string) => void }) {
  return (
    <ul className="space-y-3">
      {TEMPLATES.map((template) => {
        const active = template.id === current
        const locked = !allowed(template.id)
        return (
          <li key={template.id}>
            <button
              type="button"
              onClick={() => onChoose(template.id)}
              disabled={locked}
              aria-pressed={active}
              className={`w-full overflow-hidden rounded-[6px] border-2 bg-white text-left transition ${
                active ? 'border-[#181818]' : locked ? 'cursor-not-allowed border-[#e9e9e9]' : 'border-[#e9e9e9] hover:border-neutral-400'
              }`}
            >
              <span className={locked ? 'block opacity-50' : 'block'}>
                <TemplateSketch design={buildTemplate(template.id, 'Shop')} />
              </span>
              <span className="flex items-center justify-between gap-2 px-3 py-2.5">
                <span className="min-w-0">
                  <span className="block text-base font-semibold tracking-[-0.02em]">{template.name}</span>
                  <span className="block text-xs text-[#626262]">{template.about}</span>
                </span>
                {locked && <span className="shrink-0 rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-semibold text-neutral-700">Pro plan</span>}
                {active && <Icon name="check_circle" className="shrink-0 text-emerald-600" />}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/** A small drawing of a template in its own colours, font, corners and layouts. */
function TemplateSketch({ design: { theme, sections } }: { design: StoreDesign }) {
  const corner = { square: 0, soft: 4, round: 8 }[theme.corners]
  const hero = sections.find((s) => s.type === 'hero')?.layout
  const products = sections.find((s) => s.type === 'products')?.layout
  const title = (
    <span className="block text-lg font-bold leading-none" style={{ fontFamily: FONTS[theme.font].family }}>
      Aa Shop
    </span>
  )
  const button = <span className="block h-3.5 w-11 bg-[var(--sf-accent)]" style={{ borderRadius: corner }} />
  const picture = 'bg-[var(--sf-tint)]'
  const columns = products === 'clean' ? 3 : 4

  return (
    <span aria-hidden="true" style={themeStyle(theme)} className="block h-40 overflow-hidden bg-[var(--sf-bg)] text-[color:var(--sf-text)]">
      <span className="flex h-5 items-center justify-between border-b border-[color:var(--sf-border)] bg-[var(--sf-surface)] px-3">
        <span className="h-1.5 w-10 bg-[var(--sf-text)] opacity-70" />
        <span className="h-2.5 w-6 bg-[var(--sf-accent)]" style={{ borderRadius: corner }} />
      </span>
      {hero === 'grid' && (
        <span className="sf-panel flex h-[68px] flex-col items-center justify-center gap-2 !bg-[length:22px_22px,22px_22px,100%_100%]">
          {title}
          {button}
        </span>
      )}
      {hero === 'cover' && (
        <span className="flex h-[68px] flex-col items-start justify-center gap-2 bg-[var(--sf-accent)] px-3 text-[color:var(--sf-on-accent)]">
          {title}
          <span className="block h-3.5 w-11 bg-[var(--sf-on-accent)]" style={{ borderRadius: corner }} />
        </span>
      )}
      {(hero === 'split' || hero === 'tall') && (
        <span className="grid h-[68px] grid-cols-2 items-center gap-3 px-3 pt-2">
          <span className="space-y-2">
            {title}
            {button}
          </span>
          <span className={`h-full ${picture}`} style={{ borderRadius: corner }} />
        </span>
      )}
      <span
        className={`mx-3 mt-2.5 grid ${products === 'framed' ? 'border-l border-t border-[color:var(--sf-border)]' : 'gap-2'}`}
        style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}
      >
        {Array.from({ length: columns * 2 }, (_, n) => (
          <span key={n} className={products === 'framed' ? 'border-b border-r border-[color:var(--sf-border)] p-0.5' : ''}>
            <span
              className={`flex h-14 flex-col gap-1.5 overflow-hidden ${
                products === 'clean' ? '' : `bg-[var(--sf-surface)] pb-1.5 ${products === 'framed' ? 'shadow-sm' : 'border border-[color:var(--sf-border)]'}`
              }`}
              style={{ borderRadius: corner }}
            >
              <span className={`flex-1 ${picture}`} />
              <span className="mx-1.5 h-1 w-1/2 shrink-0 bg-[var(--sf-muted)] opacity-60" />
            </span>
          </span>
        ))}
      </span>
    </span>
  )
}

function TemplateDialog({
  name,
  onChoose,
  onCancel,
}: {
  name: string | undefined
  onChoose: (keep: boolean) => void
  onCancel: () => void
}) {
  return (
    <Dialog.Root open={!!name} onOpenChange={(open) => !open && onCancel()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content
          onInteractOutside={ignoreToasts}
          className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-[10px] bg-white p-5 text-[#181818] shadow-2xl focus:outline-none sm:p-6"
        >
          <Dialog.Title className="text-lg font-semibold tracking-[-0.02em]">Use {name}?</Dialog.Title>
          <Dialog.Description className="mt-2 text-sm text-neutral-600">
            Keep your sections and just change the look, or replace them with this template&apos;s own.
          </Dialog.Description>
          <div className="mt-5 space-y-2">
            <button type="button" onClick={() => onChoose(true)} className={`${DASHBOARD_BUTTON} tap w-full px-4 py-2 text-xs`}>
              Keep my sections
            </button>
            <button type="button" onClick={() => onChoose(false)} className={`${SMALL_BUTTON} w-full py-2`}>
              Replace my sections
            </button>
            <Dialog.Close className="tap w-full py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-900">Cancel</Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function StyleForm({ theme, onChange }: { theme: Theme; onChange: (theme: Theme) => void }) {
  return (
    <div className="space-y-5">
      <ColorInput label="Main colour" hint="Buttons and the announcement bar" value={theme.accent} onChange={(accent) => onChange({ ...theme, accent })} />
      <ColorInput
        label="Background colour"
        hint="Text switches between dark and light so it stays readable"
        value={theme.background}
        onChange={(background) => onChange({ ...theme, background })}
      />
      <fieldset>
        <legend className={LABEL}>Font</legend>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(FONTS) as FontId[]).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={theme.font === id}
              onClick={() => onChange({ ...theme, font: id })}
              style={{ fontFamily: FONTS[id].family }}
              className={`tap rounded-[4px] border-2 px-3 py-2.5 text-base font-semibold ${
                theme.font === id ? 'border-[#181818]' : 'border-[#e9e9e9] hover:border-neutral-400'
              }`}
            >
              {FONTS[id].label}
            </button>
          ))}
        </div>
      </fieldset>
      <div>
        <p className={LABEL}>Corners</p>
        <Choice
          label="Corners"
          value={theme.corners}
          options={(Object.keys(CORNERS) as CornerId[]).map((id) => ({ value: id, label: CORNERS[id].label }))}
          onChange={(corners) => onChange({ ...theme, corners })}
        />
      </div>
    </div>
  )
}

function ColorInput({ label, hint, value, onChange }: { label: string; hint: string; value: string; onChange: (hex: string) => void }) {
  const id = useId()
  return (
    <div className="flex items-center gap-3">
      <input
        id={id}
        type="color"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-14 shrink-0 cursor-pointer rounded-[4px] border border-neutral-300 bg-white p-1"
      />
      <label htmlFor={id} className="min-w-0">
        <span className="block text-xs font-semibold text-neutral-800">{label}</span>
        <span className="block text-xs text-[#626262]">{hint}</span>
      </label>
    </div>
  )
}

function FooterForm({
  footer,
  onChange,
}: {
  footer: StoreDesign['footer']
  onChange: (change: (footer: StoreDesign['footer']) => StoreDesign['footer']) => void
}) {
  const setLink = (index: number, values: Partial<{ label: string; url: string }>) =>
    onChange((f) => ({ ...f, links: f.links.map((link, i) => (i === index ? { ...link, ...values } : link)) }))
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-neutral-800">WhatsApp link</p>
          <p className="text-xs text-[#626262]">Shown once your footer has text or a link</p>
        </div>
        <Switch
          label="Show WhatsApp link"
          checked={footer.show_contact}
          onChange={() => onChange((f) => ({ ...f, show_contact: !f.show_contact }))}
        />
      </div>
      {footer.links.map((link, index) => (
        <fieldset key={index} className="space-y-3 rounded-[6px] border border-[#e9e9e9] p-3">
          <legend className="px-1 text-xs font-semibold text-[#626262]">Link {index + 1}</legend>
          <TextInput label="Name" value={link.label} max={40} placeholder="Instagram" onChange={(label) => setLink(index, { label })} />
          <TextInput label="Address" value={link.url} max={500} placeholder="https://instagram.com/yourshop" onChange={(url) => setLink(index, { url })} />
          <button
            type="button"
            onClick={() => onChange((f) => ({ ...f, links: f.links.filter((_, i) => i !== index) }))}
            className="tap text-xs font-semibold text-red-700 hover:underline"
          >
            Remove link
          </button>
        </fieldset>
      ))}
      {footer.links.length < MAX_FOOTER_LINKS && (
        <button
          type="button"
          onClick={() => onChange((f) => ({ ...f, links: [...f.links, { label: '', url: '' }] }))}
          className={`${SMALL_BUTTON} w-full py-2`}
        >
          <Icon name="add" />
          Add link
        </button>
      )}
    </>
  )
}

function TextInput({
  label,
  value,
  max,
  placeholder,
  onChange,
}: {
  label: string
  value: string
  max: number
  placeholder?: string
  onChange: (value: string) => void
}) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        maxLength={max}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className={FIELD}
      />
    </div>
  )
}

function Choice<T extends string>({
  label,
  value,
  options,
  compact = false,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string; icon?: string }[]
  /** Icons only on small screens. */
  compact?: boolean
  onChange: (value: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex max-w-full flex-wrap rounded-[4px] border border-neutral-300 bg-neutral-100 p-0.5">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`tap inline-flex items-center justify-center gap-1.5 rounded-[3px] px-3 py-1.5 text-xs font-semibold transition ${
            value === option.value ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-600 hover:text-neutral-900'
          }`}
        >
          {option.icon && <Icon name={option.icon} />}
          <span className={compact ? 'sr-only sm:not-sr-only' : ''}>{option.label}</span>
        </button>
      ))}
    </div>
  )
}

function Icon({ name, className = '' }: { name: string; className?: string }) {
  return (
    <span className={`material-symbols-rounded text-[18px] ${className}`} aria-hidden="true">
      {name}
    </span>
  )
}
