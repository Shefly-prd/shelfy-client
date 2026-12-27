interface QuantityStepperProps {
  name: string
  quantity: number
  min?: number
  max?: number
  onChange: (delta: 1 | -1) => void
}

/** Minus and plus buttons around a quantity. */
export function QuantityStepper({ name, quantity, min = 0, max = Infinity, onChange }: QuantityStepperProps) {
  return (
    <div className="flex shrink-0 items-center rounded-lg border border-gray-300 bg-white text-gray-900">
      <QuantityButton label={`Remove one ${name}`} icon="remove" disabled={quantity <= min} onClick={() => onChange(-1)} />
      <span className="min-w-6 text-center text-xs font-semibold">{quantity}</span>
      <QuantityButton label={`Add one ${name}`} icon="add" disabled={quantity >= max} onClick={() => onChange(1)} />
    </div>
  )
}

function QuantityButton({
  label,
  icon,
  disabled,
  onClick,
}: {
  label: string
  icon: string
  disabled: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="tap inline-flex h-8 w-8 items-center justify-center text-gray-700 hover:text-black disabled:text-gray-300"
    >
      <span className="material-symbols-rounded text-[16px]" aria-hidden="true">
        {icon}
      </span>
    </button>
  )
}
