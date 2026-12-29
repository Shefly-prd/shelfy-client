import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useT } from 'quick-translate-sdk/react'
import { AuthShell } from '../components/AuthShell'

const GOALS = ['sell_online', 'sell_digital'] as const

export default function OnboardingPage() {
  const navigate = useNavigate()
  const t = useT()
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
      title={t('onboarding.title')}
      subtitle={t('onboarding.subtitle')}
      onGoogle={() => {}}
      loading={false}
      hideProviders
      onBack={() => navigate(-1)}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap gap-2.5">
          {GOALS.map((goal) => {
            const isSelected = selected.includes(goal)
            return (
              <button
                key={goal}
                type="button"
                onClick={() => toggleGoal(goal)}
                aria-pressed={isSelected}
                className={`tap inline-flex items-center gap-1.5 rounded-[4px] px-4 py-2 text-xs sm:text-sm font-medium transition active:scale-[0.98] ${
                  isSelected
                    ? 'bg-[#181818] text-white shadow-sm'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200/80'
                }`}
              >
                <span aria-hidden="true">{isSelected ? '✓' : '+'}</span>
                <span>{t(`onboarding.${goal}`)}</span>
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={handleContinue}
          disabled={selected.length === 0}
          className="w-full h-11 rounded-[4px] bg-[#181818] hover:bg-[#363636] text-white text-sm font-medium transition active:scale-[0.99] disabled:opacity-50"
        >
          {t('onboarding.continue')}
        </button>
      </div>
    </AuthShell>
  )
}
