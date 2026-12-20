import { Select } from './Select'
import { COUNTRY_OPTIONS, dialCode, parsePhone, PhoneValue } from '../lib/phone'

const OPTIONS = COUNTRY_OPTIONS.map(({ code, name, dial }) => ({ value: code, label: `${name} (+${dial})` }))

interface PhoneInputProps {
  id: string
  value: PhoneValue
  onChange: (value: PhoneValue) => void
  className?: string
  required?: boolean
}

/** Country code picker plus number field. The parent draws the border. */
export function PhoneInput({ id, value, onChange, className = '', required }: PhoneInputProps) {
  const handleNumber = (typed: string) => {
    // A pasted or typed full number picks its own country.
    const isFull = typed.trim().startsWith('+') && typed.replace(/\D/g, '').length >= 8
    onChange(isFull ? parsePhone(typed) : { ...value, national: typed })
  }

  return (
    <div className={`flex items-center ${className}`}>
      <Select
        label="Country code"
        value={value.country}
        options={OPTIONS}
        onChange={(country) => onChange({ ...value, country })}
        searchable
        display={`+${dialCode(value.country)}`}
        className="-my-2 shrink-0 self-stretch rounded-md py-2 text-sm text-gray-900"
      />
      <input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        required={required}
        maxLength={24}
        value={value.national}
        onChange={(e) => handleNumber(e.target.value)}
        placeholder={value.country === 'NG' ? '8012345678' : 'Phone number'}
        className="min-w-0 flex-1 bg-transparent pl-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none"
      />
    </div>
  )
}
