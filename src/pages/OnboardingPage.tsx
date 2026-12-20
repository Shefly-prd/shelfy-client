import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthShell } from '../components/AuthShell'

const GOALS = [
  { id: 'sell_online', label: 'Sell online' },
  { id: 'sell_digital', label: 'Sell digital products' },
] as const

export default function OnboardingPage() {
  const navigate = useNavigate()
  const [countryCode, setCountryCode] = useState('NG')
  const [selected, setSelected] = useState<string[]>(['sell_online'])

  const toggleGoal = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const handleContinue = () => {
    window.localStorage.setItem('shefly.onboardingGoals', JSON.stringify(selected))
    navigate('/dashboard', { replace: true })
  }

  return (
    <AuthShell
      title="What can we help you do?"
      subtitle="Select all that apply. We'll tailor your setup."
      countryCode={countryCode}
      onCountryChange={setCountryCode}
      onGoogle={() => {}}
      onApple={() => {}}
      loading={false}
      hideProviders
      onBack={() => navigate(-1)}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap gap-2.5">
          {GOALS.map((goal) => {
            const isSelected = selected.includes(goal.id)
            return (
              <button
                key={goal.id}
                type="button"
                onClick={() => toggleGoal(goal.id)}
                aria-pressed={isSelected}
                className={`tap inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-medium transition active:scale-[0.98] ${
                  isSelected
                    ? 'bg-[#111111] text-white shadow-sm'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200/80'
                }`}
              >
                <span aria-hidden="true">{isSelected ? '✓' : '+'}</span>
                <span>{goal.label}</span>
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={handleContinue}
          disabled={selected.length === 0}
          className="w-full h-11 rounded-full bg-[#111111] hover:bg-black text-white text-sm font-medium transition active:scale-[0.99] disabled:opacity-50"
        >
          Continue
        </button>
      </div>
    </AuthShell>
  )
}
