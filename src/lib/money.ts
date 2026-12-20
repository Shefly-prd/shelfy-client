export type Currency = 'NGN' | 'USDC'

export const CURRENCY_NAME: Record<Currency, string> = { NGN: 'naira', USDC: 'USDC' }

/** Formats hundredths of a currency: 1250 -> "₦12.50" or "12.50 USDC". */
export const formatMoney = (amount: number, currency: Currency) => {
  const value = ((amount || 0) / 100).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return currency === 'USDC' ? `${value} USDC` : `₦${value}`
}
