import { createContext, ReactNode, useContext, useLayoutEffect, useRef } from 'react'

/** Which piece of a design something on the page belongs to. */
export type Target =
  | { area: 'announcement' }
  | { area: 'footer' }
  | { area: 'section'; id: string; field: 'heading' | 'text' | 'button_label' | 'image' }
  | { area: 'item'; id: string; index: number; field: 'title' | 'text' | 'image' }

interface Editing {
  setText: (at: Target, value: string) => void
  setImage: (at: Target, file: File | null) => void
  addItem: (sectionId: string) => void
  removeItem: (sectionId: string, index: number) => void
}

/** Set only in the seller's editor. On a real shop, everything below shows plain content. */
export const EditContext = createContext<Editing | null>(null)
export const useEditing = () => useContext(EditContext)

interface EditTextProps {
  at: Target
  value: string
  max: number
  placeholder: string
  multiline?: boolean
}

/** Text that the seller can click and type over. */
export function EditText({ at, value, max, placeholder, multiline = false }: EditTextProps) {
  const editing = useEditing()
  const ref = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    // Not while typing: rewriting the text would move the cursor.
    const el = ref.current
    if (el && el !== document.activeElement && el.textContent !== value) el.textContent = value
  })

  if (!editing) return <>{value}</>
  return (
    <span
      ref={ref}
      data-edit-control=""
      data-placeholder={placeholder}
      role="textbox"
      aria-label={placeholder}
      aria-multiline={multiline}
      tabIndex={0}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      spellCheck
      onKeyDown={(event) => {
        if (event.key === 'Enter' && !multiline) event.preventDefault()
        if (event.key === 'Escape') event.currentTarget.blur()
      }}
      onInput={(event) => {
        const el = event.currentTarget
        let text = el.innerText
        if (!multiline) text = text.replace(/\s*\n\s*/g, ' ')
        // Browsers leave a line break behind in an emptied field, which would hide the placeholder.
        if (!text.trim()) el.textContent = text = ''
        if (text.length > max || (!multiline && el.innerText.includes('\n'))) {
          text = text.slice(0, max)
          el.textContent = text
          window.getSelection()?.selectAllChildren(el)
          window.getSelection()?.collapseToEnd()
        }
        editing.setText(at, text)
      }}
      className={`edit-text ${multiline ? 'block whitespace-pre-wrap' : 'inline-block max-w-full'}`}
    />
  )
}

const CONTROL =
  'inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 font-sans text-xs font-semibold text-gray-900 shadow-sm hover:bg-gray-50'

/** Buttons to add, change or remove a picture. */
export function EditImage({ at, value, className = '' }: { at: Target; value: string; className?: string }) {
  const editing = useEditing()
  if (!editing) return null
  return (
    <span data-edit-control="" className={`flex flex-wrap gap-2 ${className}`}>
      <label className={`${CONTROL} focus-within:ring-2 focus-within:ring-[#1665d8]`}>
        <span className="material-symbols-rounded text-[18px]" aria-hidden="true">
          add_photo_alternate
        </span>
        {value ? 'Change picture' : 'Add picture'}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = '' // so the same file can be picked again
            if (file) editing.setImage(at, file)
          }}
        />
      </label>
      {value && (
        <button type="button" onClick={() => editing.setImage(at, null)} className={CONTROL}>
          Remove
        </button>
      )}
    </span>
  )
}

/** A list entry the seller can remove. */
export function RemoveItem({ sectionId, index, name }: { sectionId: string; index: number; name: string }) {
  const editing = useEditing()
  if (!editing) return null
  return (
    <button
      type="button"
      data-edit-control=""
      onClick={() => editing.removeItem(sectionId, index)}
      aria-label={`Remove ${name} ${index + 1}`}
      title={`Remove ${name}`}
      className="absolute -right-2 -top-2 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-900 shadow-sm hover:bg-red-50 hover:text-red-700"
    >
      <span className="material-symbols-rounded text-[16px]" aria-hidden="true">
        close
      </span>
    </button>
  )
}

export function AddItem({ sectionId, children }: { sectionId: string; children: ReactNode }) {
  const editing = useEditing()
  if (!editing) return null
  return (
    <button type="button" data-edit-control="" onClick={() => editing.addItem(sectionId)} className={`${CONTROL} mt-4`}>
      <span className="material-symbols-rounded text-[18px]" aria-hidden="true">
        add
      </span>
      {children}
    </button>
  )
}
