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
