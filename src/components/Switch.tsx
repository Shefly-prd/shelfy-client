interface SwitchProps {
  checked: boolean
  label: string
  onChange: () => void
  disabled?: boolean
  describedBy?: string
}

/** The dashboard's on/off switch. */
export function Switch({ checked, label, onChange, disabled, describedBy }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      aria-describedby={describedBy}
      disabled={disabled}
      onClick={onChange}
      className="tap group inline-flex shrink-0 items-center justify-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 disabled:opacity-50"
    >
      <span className="flex h-6 w-11 items-center rounded-full bg-gray-300 p-0.5 transition group-aria-checked:bg-[#16181d]">
        <span className="h-5 w-5 rounded-full bg-white shadow transition group-aria-checked:translate-x-5" />
      </span>
    </button>
  )
}
