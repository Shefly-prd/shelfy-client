import { useEffect, useState } from 'react'
import Avatar from 'boring-avatars'

export type AdminSection = 'overview' | 'admins'
export type AdminNavItem = { id: AdminSection; label: string; icon: string }

type Props = {
  items: AdminNavItem[]
  section: AdminSection
  onSelect: (section: AdminSection) => void
  role: string
  open: boolean
  onClose: () => void
  loggingOut: boolean
  onLogout: () => void
}

/** Looks and behaves like the sidebar in pages/Dashboard.tsx. */
export function AdminSidebar({ items, section, onSelect, role, open, onClose, loggingOut, onLogout }: Props) {
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const toggleLabel = collapsed ? 'Expand sidebar' : 'Collapse sidebar'

  return (
    <>
      {open && <div onClick={onClose} className="fixed inset-0 z-30 bg-black/40 lg:hidden" />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-full w-60 flex-col border-r border-[#e9e9e9] bg-[#f9f9f9] transition-all duration-200 lg:static lg:translate-x-0 ${
          collapsed ? 'lg:w-[68px]' : ''
        } ${open ? 'translate-x-0' : 'invisible -translate-x-full lg:visible'}`}
      >
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
          <div className={`flex items-center justify-between pt-1 ${collapsed ? 'px-1 lg:justify-center' : 'px-2'}`}>
            <span className={`text-[22px] font-bold leading-none tracking-[-0.04em] ${collapsed ? 'lg:hidden' : ''}`}>
              Shefly<span className="text-[#1665d8]">.</span>
            </span>
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={toggleLabel}
              title={toggleLabel}
              className="hidden h-7 w-7 items-center justify-center rounded-[3px] text-[#626262] transition hover:bg-[#ececec] hover:text-[#181818] lg:inline-flex"
            >
              <span className="material-symbols-rounded text-[18px]" aria-hidden="true">
                {collapsed ? 'left_panel_open' : 'left_panel_close'}
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sidebar"
              className="tap inline-flex items-center justify-center text-[#626262] hover:text-[#181818] lg:hidden"
            >
              <span className="material-symbols-rounded text-[20px]" aria-hidden="true">close</span>
            </button>
          </div>

          <nav aria-label="Admin" className="space-y-px">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                title={item.label}
                aria-current={section === item.id ? 'page' : undefined}
                className={`tap flex !min-h-[38px] w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-sm font-medium tracking-[-0.01em] transition lg:!min-h-0 lg:py-1.5 lg:text-[13px] ${
                  collapsed ? 'lg:justify-center lg:px-0' : ''
                } ${
                  section === item.id
                    ? 'bg-white shadow-[0_1px_2px_rgba(24,24,24,0.08),0_8px_16px_-8px_rgba(24,24,24,0.16)]'
                    : 'text-[#4d4d4d] hover:bg-[#ececec] hover:text-[#181818]'
                }`}
              >
                <span className="material-symbols-rounded shrink-0 text-[18px]" aria-hidden="true">{item.icon}</span>
                <span className={collapsed ? 'lg:sr-only' : ''}>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="shrink-0 space-y-2.5 border-t border-[#e9e9e9] p-3">
          <div
            title="Shefly admin"
            className={`flex items-center gap-2.5 rounded-[6px] border border-[#e9e9e9] bg-white px-2.5 py-2 ${collapsed ? 'lg:justify-center lg:px-1' : ''}`}
          >
            <Avatar
              name="Shefly admin"
              variant="beam"
              size={28}
              square
              colors={['#2563eb', '#60a5fa', '#fbbf24', '#f472b6', '#34d399']}
              className="shrink-0 rounded-[3px]"
              aria-hidden="true"
            />
            <div className={`min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
              <p className="truncate text-xs font-semibold">Shefly admin</p>
              <p className="truncate text-[11px] text-[#626262]">{role}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            disabled={loggingOut}
            title="Logout"
            className="tap flex w-full items-center justify-center gap-2 rounded-[4px] border border-[#dcdcdc] bg-white px-2.5 py-2 text-xs font-medium transition hover:bg-[#f1f1f1] disabled:opacity-50"
          >
            <span className="material-symbols-rounded text-[16px]" aria-hidden="true">logout</span>
            <span className={collapsed ? 'lg:sr-only' : ''}>{loggingOut ? 'Logging out…' : 'Logout'}</span>
          </button>
        </div>
      </aside>
    </>
  )
}
