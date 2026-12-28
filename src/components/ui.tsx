import { VariantProps } from 'class-variance-authority'
import { cn } from './utils'

/** The storefront's main button; add padding and text size where used. */
export const PRIMARY_BUTTON =
  'inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#16181d] hover:bg-black font-semibold text-white transition disabled:opacity-50'

/** The seller dashboard's main button, in the landing page's style. */
export const DASHBOARD_BUTTON =
  'inline-flex items-center justify-center gap-1.5 rounded-[4px] bg-[#181818] hover:bg-[#363636] font-semibold text-white transition disabled:opacity-50'

// Button component with bright theme
export function Button({
  className,
  variant = 'primary',
  size = 'md',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string; size?: string }) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center rounded-lg text-center font-medium transition-all',
        // Base variants
        variant === 'primary'
          ? 'bg-[#2563eb] text-white hover:bg-[#1d4ed8] active:scale-95'
          : variant === 'outline'
          ? 'bg-white border border-gray-200 text-gray-900 hover:bg-gray-50 active:scale-95'
          : variant === 'secondary'
          ? 'bg-gray-900 text-white hover:bg-gray-800 active:scale-95'
          : 'bg-transparent text-gray-600 hover:text-gray-900',
        // Sizes
        size === 'sm'
          ? 'px-3 py-1.5 text-sm'
          : size === 'md'
          ? 'px-6 py-3 text-base'
          : size === 'lg'
          ? 'px-8 py-4 text-lg'
          : 'px-6 py-3 text-base',
        className,
      )}
      {...props}
    />
  )
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: VariantProps<typeof Button>['variant']
  size?: VariantProps<typeof Button>['size']
}
