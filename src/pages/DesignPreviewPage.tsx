import { ReactNode, useEffect, useMemo, useState } from 'react'
import { EditContext, Target } from '../components/storefront/edit'
import { SECTION_LIST, SectionBody, sectionTop, StoreFooter, StoreHeader } from '../components/storefront/StoreLayout'
import type { PublicProduct, PublicStore } from '../lib/api'
import { MAX_SECTIONS, Section, SECTION_INFO, StoreDesign, themeStyle } from '../lib/design'
import type { DesignEdit } from '../lib/designEdit'

export interface PreviewData {
  store: PublicStore
  products: PublicProduct[]
  design: StoreDesign
}

/** Messages between the editor and this page, which it shows in a frame. */
export type PreviewMessage =
  | { type: 'shefly-preview-ready' }
  | { type: 'shefly-preview-data'; data: PreviewData }
  | { type: 'shefly-preview-show'; id: string }
  | { type: 'shefly-preview-edit'; edit: DesignEdit }
  | { type: 'shefly-preview-image'; at: Target; file: File }
  | { type: 'shefly-preview-settings'; id: string }
  | { type: 'shefly-preview-add'; index: number }

const send = (message: PreviewMessage) => window.parent.postMessage(message, window.location.origin)
const edit = (change: DesignEdit) => send({ type: 'shefly-preview-edit', edit: change })

const EDITING = {
  setText: (at: Target, value: string) => edit({ do: 'set', at, value }),
  setImage: (at: Target, file: File | null) =>
    file ? send({ type: 'shefly-preview-image', at, file }) : edit({ do: 'set', at, value: '' }),
  addItem: (id: string) => edit({ do: 'add-item', id }),
  removeItem: (id: string, index: number) => edit({ do: 'remove-item', id, index }),
}

/** The shop itself, editable in place. In a frame, so phone and desktop widths lay out for real. */
export default function DesignPreviewPage() {
  const [data, setData] = useState<PreviewData | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  // A new object each time, so the same section can be shown twice.
  const [show, setShow] = useState<{ id: string } | null>(null)

  useEffect(() => {
    const onMessage = (event: MessageEvent<PreviewMessage>) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return
      if (event.data?.type === 'shefly-preview-data') setData(event.data.data)
      if (event.data?.type === 'shefly-preview-show') setShow({ id: event.data.id })
    }
    // A scrollbar would make the phone preview narrower than a phone.
    document.documentElement.classList.add('no-scrollbar')
    window.addEventListener('message', onMessage)
    if (window.parent !== window) send({ type: 'shefly-preview-ready' })
    return () => window.removeEventListener('message', onMessage)
  }, [])

  useEffect(() => {
    if (!show) return
    setSelected(show.id)
    document.querySelector(`[data-section="${CSS.escape(show.id)}"]`)?.scrollIntoView({ block: 'center' })
  }, [show])

  const hasHero = useMemo(() => !!data?.design.sections.some((s) => s.type === 'hero' && !s.hidden), [data])

  if (!data) return null
  const { store, products, design } = data
  const { sections } = design
  const canAdd = sections.length < MAX_SECTIONS

  return (
    <EditContext.Provider value={EDITING}>
      <div
        style={themeStyle(design.theme)}
        // Nothing here opens or buys: a click outside the editing controls only selects a section.
        onClickCapture={(event) => {
          const target = event.target as Element
          setSelected(target.closest('[data-section]')?.getAttribute('data-section') ?? null)
          if (target.closest('[data-edit-control]:not(.edit-text)')) return
          event.preventDefault()
          event.stopPropagation()
        }}
        // Keyboard focus selects too, since the tools only follow the selection at phone width.
        onFocusCapture={(event) => {
          const id = event.target.closest('[data-section]')?.getAttribute('data-section')
          if (id) setSelected(id)
        }}
        className="storefront flex min-h-dvh flex-col bg-[var(--sf-bg)] text-[color:var(--sf-text)] max-sm:pb-16"
      >
        <StoreHeader store={store} homeHref="/" announcement={design.announcement} count={0} onCart={() => {}} />
        <main className="flex-1">
          <div className={SECTION_LIST}>
            {sections.map((section, index) => (
              <Frame
                key={section.id}
                id={section.id}
                selected={selected === section.id}
                className={section.hidden ? '' : sectionTop(section, index)}
                // Sections have space between them, so the line can stand clear of the text. A full-width hero has edges of its own.
                line={section.type === 'hero' && section.layout === 'cover' ? undefined : index === 0 ? 'top-1 -bottom-2' : '-inset-y-2'}
                toolbar={<SectionTools section={section} first={index === 0} last={index === sections.length - 1} />}
              >
                {section.hidden ? (
                  <p className="mx-auto max-w-6xl px-4 py-5 text-sm text-[color:var(--sf-muted)] sm:px-6">
                    {SECTION_INFO[section.type]?.label} (hidden from shoppers)
                  </p>
                ) : (
                  <SectionBody section={section} pageTitle={!hasHero} store={store} products={products} homeHref="/" onAdd={() => {}} />
                )}
                {canAdd && <AddHere index={index + 1} always={selected === section.id || index === sections.length - 1} />}
              </Frame>
            ))}
          </div>
        </main>
        <Frame
          id="footer"
          selected={selected === "footer"}
          toolbar={<Tool icon="link" label="Footer links" text onClick={() => send({ type: 'shefly-preview-settings', id: 'footer' })} />}
        >
          <StoreFooter store={store} footer={design.footer} />
        </Frame>
      </div>
    </EditContext.Provider>
  )
}

/**
 * Outlines a section and shows its tools while it is pointed at or selected. At phone width the
 * tools sit at the bottom of the screen, and only for the selected section, so they never cover its text.
 */
function Frame({
  id,
  selected,
  toolbar,
  line = 'inset-y-1',
  className = '',
  children,
}: {
  id: string
  selected: boolean
  toolbar: ReactNode
  /** Where the outline's top and bottom sit. */
  line?: string
  className?: string
  children: ReactNode
}) {
  return (
    <section
      data-section={id}
      className={`group/frame relative ${selected ? 'z-10' : ''} ${className}`}
    >
      {children}
      {/* On top of the section and in from the sides, so neither its pictures nor the edge of the screen cuts the line off. */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-1 z-10 rounded-md border-[3px] border-[#2563eb] shadow-[0_0_0_1px_#fff,inset_0_0_0_1px_#fff] group-hover/frame:block ${line} ${
          selected ? 'block' : 'hidden'
        }`}
      />
      <div
        data-edit-control=""
        className={`fixed bottom-3 left-1/2 z-30 -translate-x-1/2 rounded-xl border border-gray-200 bg-white p-0.5 font-sans text-gray-900 shadow-lg sm:absolute sm:bottom-auto sm:left-auto sm:right-2 sm:top-2 sm:z-10 sm:translate-x-0 sm:group-focus-within/frame:flex sm:group-hover/frame:flex ${
          selected ? 'flex' : 'hidden'
        }`}
      >
        {toolbar}
      </div>
    </section>
  )
}

function SectionTools({ section, first, last }: { section: Section; first: boolean; last: boolean }) {
  const { id } = section
  const info = SECTION_INFO[section.type]
  return (
    <>
      <Tool icon="arrow_upward" label={`Move ${info.label} up`} disabled={first} onClick={() => edit({ do: 'move', id, by: -1 })} />
      <Tool icon="arrow_downward" label={`Move ${info.label} down`} disabled={last} onClick={() => edit({ do: 'move', id, by: 1 })} />
      {(info.layouts || info.link) && !section.hidden && (
        <Tool icon="tune" label={`${info.label} layout`} onClick={() => send({ type: 'shefly-preview-settings', id })} />
      )}
      {section.type !== 'products' && (
        <>
          <Tool
            icon={section.hidden ? 'visibility_off' : 'visibility'}
            label={`${section.hidden ? 'Show' : 'Hide'} ${info.label}`}
            onClick={() => edit({ do: 'toggle', id })}
          />
          <Tool icon="delete" label={`Remove ${info.label}`} onClick={() => edit({ do: 'remove', id })} />
        </>
      )}
    </>
  )
}

function Tool({ icon, label, text, disabled, onClick }: { icon: string; label: string; text?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold hover:bg-gray-100 disabled:opacity-30"
    >
      <span className="material-symbols-rounded text-[20px]" aria-hidden="true">
        {icon}
      </span>
      {text && label}
    </button>
  )
}

/** Adds a section below this one. */
function AddHere({ index, always }: { index: number; always: boolean }) {
  return (
    <div
      data-edit-control=""
      className={`absolute inset-x-0 -bottom-9 z-20 justify-center group-hover/frame:flex sm:-bottom-11 ${always ? 'flex' : 'hidden'}`}
    >
      <button
        type="button"
        onClick={() => send({ type: 'shefly-preview-add', index })}
        className="inline-flex h-8 items-center gap-1 rounded-full bg-[#2563eb] px-3 font-sans text-xs font-semibold text-white shadow hover:bg-[#1d4ed8]"
      >
        <span className="material-symbols-rounded text-[16px]" aria-hidden="true">
          add
        </span>
        Add section
      </button>
    </div>
  )
}
