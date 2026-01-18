import { diagnoseError, type ErrorCategory } from '@pipeit/core'

export interface ParsedError {
  title: string
  message: string
  code?: number
  type: 'amm' | 'anchor' | 'wallet' | 'network' | 'simulation_failed' | 'unknown'
  logs?: string[]
  suggestion?: string
  programAddress?: string
  rawMessage?: string
}

// Map Pipeit's ErrorCategory to user-friendly titles
function getTitleForCategory(category: ErrorCategory): string {
  switch (category) {
    case 'blockhash_expired':
      return 'Transaction expired'
    case 'insufficient_funds':
      return 'Insufficient funds'
    case 'missing_signature':
      return 'Missing signature'
    case 'simulation_failed':
      return 'Transaction simulation failed'
    case 'program_error':
      return 'Program error'
    case 'invalid_account':
      return 'Invalid account'
    case 'invalid_data':
      return 'Invalid data'
    case 'network_error':
      return 'Network error'
    case 'user_rejected':
      return 'Transaction cancelled'
    default:
      return 'Transaction failed'
  }
}

// Map Pipeit's ErrorCategory to our type
function getTypeForCategory(category: ErrorCategory): ParsedError['type'] {
  switch (category) {
    case 'user_rejected':
      return 'wallet'
    case 'network_error':
      return 'network'
    case 'simulation_failed':
      return 'simulation_failed'
    case 'program_error':
    case 'invalid_account':
    case 'invalid_data':
      return 'anchor'
    default:
      return 'unknown'
  }
}

export function parseSolanaError(error: unknown): ParsedError {
  // Log the full error for debugging
  console.error('[parseSolanaError] Raw error:', error)

  // Use Pipeit's diagnoseError to get actual logs and diagnosis
  const diagnosis = diagnoseError(error)

  console.log('[parseSolanaError] Diagnosis:', {
    category: diagnosis.category,
    summary: diagnosis.summary,
    errorCode: diagnosis.errorCode,
    logs: diagnosis.logs,
    programAddress: diagnosis.programAddress,
  })

  return {
    title: getTitleForCategory(diagnosis.category),
    message: diagnosis.summary,
    code: diagnosis.errorCode,
    type: getTypeForCategory(diagnosis.category),
    logs: diagnosis.logs,
    suggestion: diagnosis.suggestion,
    programAddress: diagnosis.programAddress,
    rawMessage: diagnosis.details,
  }
}
