import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function ellipsify(str = '', len = 4, delimiter = '..') {
  const strLen = str.length
  const limit = len * 2 + delimiter.length

  return strLen >= limit ? str.substring(0, len) + delimiter + str.substring(strLen - len, strLen) : str
}

/**
 * Format a number string with thousand separators
 * @param value - Raw numeric string (e.g., "10000" or "10000.50")
 * @returns Formatted string with commas (e.g., "10,000" or "10,000.50")
 */
export function formatNumberWithCommas(value: string): string {
  if (!value) return ''

  // Remove existing commas
  const cleaned = value.replace(/,/g, '')

  // Split into integer and decimal parts
  const parts = cleaned.split('.')
  const integerPart = parts[0]
  const decimalPart = parts[1]

  // Add thousand separators to integer part
  const formatted = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')

  // Reassemble with decimal if present
  return decimalPart !== undefined ? `${formatted}.${decimalPart}` : formatted
}

/**
 * Remove formatting from a number string for parsing
 * @param value - Formatted string (e.g., "10,000.50")
 * @returns Clean numeric string (e.g., "10000.50")
 */
export function removeNumberFormatting(value: string): string {
  return value.replace(/,/g, '')
}

/**
 * Convert raw bigint reserves to UI number (float)
 * @param amount - Raw bigint amount (e.g., lamports)
 * @param decimals - Token decimals (e.g., 9 for SOL, 6 for USDC)
 * @returns Number adjusted for decimals
 */
export function reservesToUiAmount(amount: bigint, decimals: number): number {
  const divisor = BigInt(10 ** decimals)
  const integerPart = amount / divisor
  const fractionalPart = amount % divisor
  return Number(integerPart) + Number(fractionalPart) / Number(divisor)
}

/**
 * Format raw token reserves for display, adjusting for decimals
 * @param amount - Raw bigint amount (e.g., lamports)
 * @param decimals - Token decimals (e.g., 9 for SOL, 6 for USDC)
 * @returns Formatted string with appropriate suffix (K, M, B)
 */
export function formatReservesWithDecimals(amount: bigint, decimals: number): string {
  const num = reservesToUiAmount(amount, decimals)

  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(2)}B`
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(2)}M`
  if (num >= 1_000) return `${(num / 1_000).toFixed(2)}K`
  if (num >= 1) return num.toFixed(2)
  return num.toFixed(6) // Show more precision for small amounts
}

/**
 * Format a number for display, removing unnecessary trailing zeros
 * @param amount - Number to format
 * @param maxDecimals - Maximum decimal places (default 6)
 * @returns Formatted string without trailing zeros (e.g., "1000" instead of "1000.00")
 */
export function formatAmount(amount: number, maxDecimals: number = 6): string {
  if (isNaN(amount)) return '0'
  // Use toFixed to limit decimals, then remove trailing zeros
  const fixed = amount.toFixed(maxDecimals)
  // Remove trailing zeros after decimal point, and the decimal point if no decimals remain
  return fixed.replace(/\.?0+$/, '') || '0'
}

/**
 * Convert a UI amount string to raw bigint without floating-point precision loss.
 * Uses string manipulation to avoid IEEE 754 floating-point errors.
 * @param amount - UI amount string (e.g., "0.063245", "1,234.5")
 * @param decimals - Token decimals (e.g., 9 for SOL, 6 for USDC)
 * @returns Raw bigint amount (e.g., 63245000n for "0.063245" with 9 decimals)
 */
export function uiAmountToRaw(amount: string, decimals: number): bigint {
  if (!amount || amount === '') return BigInt(0)

  // Remove commas from formatted numbers
  const cleaned = amount.replace(/,/g, '')

  // Handle negative sign
  const isNegative = cleaned.startsWith('-')
  const unsigned = isNegative ? cleaned.slice(1) : cleaned

  // Split into integer and fractional parts
  const [integerPart = '0', fractionalPart = ''] = unsigned.split('.')

  // Pad or truncate fractional part to match decimals
  const paddedFraction = fractionalPart.padEnd(decimals, '0').slice(0, decimals)

  // Combine into single string and convert to bigint
  const rawString = integerPart + paddedFraction

  // Remove leading zeros but keep at least one digit
  const normalized = rawString.replace(/^0+/, '') || '0'

  const result = BigInt(normalized)
  return isNegative ? -result : result
}

/**
 * Calculate swap output using constant product formula (x * y = k)
 * With 0.3% fee (same as Uniswap V2)
 * @param amountIn - Input amount (UI units)
 * @param reserveIn - Reserve of input token (UI units)
 * @param reserveOut - Reserve of output token (UI units)
 * @returns Output amount (UI units)
 */
export function calculateSwapOutput(
  amountIn: number,
  reserveIn: number,
  reserveOut: number
): number {
  if (amountIn <= 0 || reserveIn <= 0 || reserveOut <= 0) return 0

  // Apply 0.3% fee (997/1000)
  const amountInWithFee = amountIn * 997
  const numerator = amountInWithFee * reserveOut
  const denominator = reserveIn * 1000 + amountInWithFee

  return numerator / denominator
}

/**
 * Calculate price impact percentage
 * @param amountIn - Input amount
 * @param amountOut - Output amount
 * @param reserveIn - Reserve of input token
 * @param reserveOut - Reserve of output token
 * @returns Price impact as percentage
 */
export function calculatePriceImpact(
  amountIn: number,
  amountOut: number,
  reserveIn: number,
  reserveOut: number
): number {
  if (reserveIn <= 0 || reserveOut <= 0 || amountIn <= 0) return 0

  const spotPrice = reserveOut / reserveIn
  const executionPrice = amountOut / amountIn
  const impact = ((spotPrice - executionPrice) / spotPrice) * 100

  return Math.max(0, impact)
}
