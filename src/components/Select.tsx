import * as Popover from '@radix-ui/react-popover'
import { KeyboardEvent, ReactNode, useEffect, useId, useRef, useState } from 'react'

export interface SelectOption<T extends string = string> {
  value: T
  label: string
  disabled?: boolean
}

interface SelectProps<T extends string> {
  value: T
  options: readonly SelectOption<T>[]
  onChange: (value: T) => void
  /** Match a <label htmlFor>. Without a visible label, pass `label` instead. */
  id?: string
  label?: string
  disabled?: boolean
  /** Adds a search box, for long lists. */
  searchable?: boolean
  /** Shown on the closed control in place of the option's label. */
  display?: ReactNode
  /** Replaces the default bordered field style. */
  className?: string
}

const FIELD =
  'tap w-full rounded-[4px] border border-neutral-300 bg-white px-3 py-2 text-sm text-gray-900 focus-visible:border-gray-900'

/** The app's dropdown, used everywhere in place of the browser's own <select>. */
export function Select<T extends string>({
  value,
  options,
  onChange,
  id,
  label,
  disabled,
  searchable = false,
  display,
  className = FIELD,
}: SelectProps<T>) {
  const listId = useId()
  const listRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const typed = useRef({ text: '', at: 0 })
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const selected = options.find((option) => option.value === value)
  const q = query.trim().toLowerCase()
  const shown = q ? options.filter((option) => option.label.toLowerCase().includes(q)) : options
  const activeId = shown[active] ? `${listId}-${active}` : undefined

  useEffect(() => {
    if (open && activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' })
  }, [open, activeId])

  const handleOpenChange = (next: boolean) => {
    setOpen(next)
    if (!next) return
    setQuery('')
    setActive(Math.max(0, options.findIndex((option) => option.value === value)))
  }

  const choose = (option: SelectOption<T> | undefined) => {
    if (!option || option.disabled) return
    setOpen(false)
    if (option.value !== value) onChange(option.value)
  }

  /** Next option that can be picked, from `start` in the direction of `step`; stays put if there is none. */
  const move = (start: number, step: 1 | -1) => {
    for (let i = start; i >= 0 && i < shown.length; i += step) {
      if (!shown[i].disabled) return setActive(i)
    }
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    const inSearch = event.target === searchRef.current
    if (event.key === 'ArrowDown') move(active + 1, 1)
    else if (event.key === 'ArrowUp') move(active - 1, -1)
    else if (event.key === 'Home' && !inSearch) move(0, 1)
    else if (event.key === 'End' && !inSearch) move(shown.length - 1, -1)
    else if (event.key === 'Enter' || (event.key === ' ' && !inSearch)) choose(shown[active])
    else if (event.key === 'Tab') setOpen(false)
    else {
      if (!inSearch && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        // Typing jumps to the matching option.
        const now = Date.now()
        typed.current = { text: (now - typed.current.at < 700 ? typed.current.text : '') + event.key.toLowerCase(), at: now }
        const match = shown.findIndex(
          (option) => !option.disabled && option.label.toLowerCase().startsWith(typed.current.text),
        )
        if (match >= 0) setActive(match)
      }
      return
    }
    event.preventDefault()
  }

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange} modal>
      <Popover.Trigger asChild>
        <button
          type="button"
          id={id}
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-label={label}
          disabled={disabled}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault()
              handleOpenChange(true)
            }
          }}
          className={`inline-flex items-center justify-between gap-1.5 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
        >
          <span className="min-w-0 truncate">{display ?? selected?.label}</span>
          <span className="material-symbols-rounded shrink-0 text-[18px] opacity-60" aria-hidden="true">
            expand_more
          </span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={4}
          collisionPadding={12}
          onKeyDown={handleKeyDown}
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            // On touch screens, don't bring up the keyboard until the search box is tapped.
            const touch = window.matchMedia('(pointer: coarse)').matches
            ;(searchable && !touch ? searchRef.current : listRef.current)?.focus()
            // Centred, so it's still in view if the list then shrinks to fit the screen.
            if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'center' })
          }}
          className="z-[60] flex max-h-[min(20rem,var(--radix-popover-content-available-height,20rem))] min-w-[max(10rem,var(--radix-popover-trigger-width))] max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-xl border border-gray-200 bg-white text-sm text-[#111317] shadow-lg focus:outline-none"
        >
          {searchable && (
            <div className="shrink-0 border-b border-gray-200 p-2">
              <input
                ref={searchRef}
                type="text"
                role="combobox"
                aria-label={`Search ${label?.toLowerCase() || 'options'}`}
                aria-expanded="true"
                aria-controls={listId}
                aria-activedescendant={activeId}
                aria-autocomplete="list"
                autoComplete="off"
                placeholder="Search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setActive(0)
                }}
                className="tap w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:border-gray-900 focus:outline-none"
              />
            </div>
          )}
          <div
            ref={listRef}
            id={listId}
            role="listbox"
            aria-label={label || 'Options'}
            aria-activedescendant={activeId}
            tabIndex={-1}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1 focus:outline-none"
          >
            {shown.map((option, index) => (
              <div
                key={option.value}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={option.value === value}
                aria-disabled={option.disabled || undefined}
                onClick={() => choose(option)}
                onPointerMove={() => !option.disabled && active !== index && setActive(index)}
                className={`tap flex items-center justify-between gap-3 rounded-lg px-3 py-2 ${
                  option.disabled ? 'cursor-not-allowed text-gray-400' : 'cursor-pointer'
                } ${active === index && !option.disabled ? 'bg-gray-100' : ''} ${
                  option.value === value ? 'font-semibold' : ''
                }`}
              >
                <span className="min-w-0 break-words">{option.label}</span>
                {option.value === value && (
                  <span className="material-symbols-rounded shrink-0 text-[18px]" aria-hidden="true">
                    check
                  </span>
                )}
              </div>
            ))}
            {shown.length === 0 && <p className="px-3 py-4 text-center text-gray-500">No matches</p>}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
