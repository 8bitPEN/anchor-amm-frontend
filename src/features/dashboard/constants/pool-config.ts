/**
 * Canonical Pool Configuration
 *
 * Defines the canonical Token A / Token B ordering for each liquidity pool.
 * This ensures that the bonding curve graph always displays tokens in a consistent
 * orientation, regardless of swap direction in the UI.
 *
 * Architecture:
 * - Each pool has a fixed Token A (X-axis) and Token B (Y-axis)
 * - The swap UI can show either direction (A→B or B→A)
 * - The graph always maintains canonical orientation
 */

export interface CanonicalPoolPair {
  poolKey: string          // Unique identifier (e.g., "SOL-USDC")
  tokenA: string           // Symbol of canonical Token A (X-axis)
  tokenB: string           // Symbol of canonical Token B (Y-axis)
  tokenAMint: string       // Mint address for Token A
  tokenBMint: string       // Mint address for Token B
  reservesA: number        // Mock reserves for Token A
  reservesB: number        // Mock reserves for Token B
}

export interface CanonicalOrientation {
  isReversed: boolean      // true if swap UI shows B→A instead of A→B
  reservesX: number        // Token A reserves (always X-axis)
  reservesY: number        // Token B reserves (always Y-axis)
}

/**
 * Canonical pool definitions
 *
 * Token A is always shown on the X-axis, Token B on the Y-axis.
 * These orderings match the smart contract's tokenAMint/tokenBMint structure.
 */
export const CANONICAL_POOL_PAIRS: Record<string, CanonicalPoolPair> = {
  'SOL-USDC': {
    poolKey: 'SOL-USDC',
    tokenA: 'SOL',
    tokenB: 'USDC',
    tokenAMint: 'So11111111111111111111111111111111111111112',
    tokenBMint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    reservesA: 50000,       // 50k SOL
    reservesB: 7266000,     // 7.266M USDC (price: 1 SOL ≈ 145.32 USDC)
  },
  'SOL-USDT': {
    poolKey: 'SOL-USDT',
    tokenA: 'SOL',
    tokenB: 'USDT',
    tokenAMint: 'So11111111111111111111111111111111111111112',
    tokenBMint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
    reservesA: 50000,       // 50k SOL
    reservesB: 7266000,     // 7.266M USDT (price: 1 SOL ≈ 145.32 USDT)
  },
  'USDC-USDT': {
    poolKey: 'USDC-USDT',
    tokenA: 'USDC',
    tokenB: 'USDT',
    tokenAMint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    tokenBMint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
    reservesA: 1000000,     // 1M USDC
    reservesB: 1000000,     // 1M USDT (price: 1:1)
  },
  'SOL-RAY': {
    poolKey: 'SOL-RAY',
    tokenA: 'SOL',
    tokenB: 'RAY',
    tokenAMint: 'So11111111111111111111111111111111111111112',
    tokenBMint: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R',
    reservesA: 50000,       // 50k SOL
    reservesB: 1600000,     // 1.6M RAY (price: 1 SOL ≈ 32 RAY)
  },
  'USDC-RAY': {
    poolKey: 'USDC-RAY',
    tokenA: 'USDC',
    tokenB: 'RAY',
    tokenAMint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    tokenBMint: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R',
    reservesA: 500000,      // 500k USDC
    reservesB: 16000000,    // 16M RAY
  },
}

/**
 * Look up canonical pool from any token order
 *
 * @param symbolA - First token symbol
 * @param symbolB - Second token symbol
 * @returns Canonical pool definition or null if not found
 *
 * @example
 * getCanonicalPool('SOL', 'USDC') // Returns SOL-USDC pool
 * getCanonicalPool('USDC', 'SOL') // Also returns SOL-USDC pool (same canonical pool)
 */
export function getCanonicalPool(
  symbolA: string,
  symbolB: string
): CanonicalPoolPair | null {
  // Try direct lookup (A-B)
  const directKey = `${symbolA}-${symbolB}`
  if (CANONICAL_POOL_PAIRS[directKey]) {
    return CANONICAL_POOL_PAIRS[directKey]
  }

  // Try reversed lookup (B-A)
  const reversedKey = `${symbolB}-${symbolA}`
  if (CANONICAL_POOL_PAIRS[reversedKey]) {
    return CANONICAL_POOL_PAIRS[reversedKey]
  }

  // Pool not found
  console.warn(`⚠️ No canonical pool found for ${symbolA}/${symbolB}`)
  return null
}

/**
 * Determine if swap UI is showing reversed order relative to canonical pool
 *
 * @param pool - Canonical pool definition
 * @param fromSymbol - Token being swapped FROM in the UI
 * @param toSymbol - Token being swapped TO in the UI
 * @returns Orientation info with isReversed flag and canonical reserves
 *
 * @example
 * // Pool: SOL-USDC (canonical: A=SOL, B=USDC)
 * getCanonicalOrientation(pool, 'SOL', 'USDC') // { isReversed: false, ... }
 * getCanonicalOrientation(pool, 'USDC', 'SOL') // { isReversed: true, ... }
 */
export function getCanonicalOrientation(
  pool: CanonicalPoolPair,
  fromSymbol: string,
  toSymbol: string
): CanonicalOrientation {
  // Check if UI is showing A→B (canonical) or B→A (reversed)
  const isCanonicalOrder = fromSymbol === pool.tokenA && toSymbol === pool.tokenB
  const isReversedOrder = fromSymbol === pool.tokenB && toSymbol === pool.tokenA

  if (!isCanonicalOrder && !isReversedOrder) {
    console.warn(
      `⚠️ Token symbols ${fromSymbol}/${toSymbol} don't match pool ${pool.poolKey}`,
      'Expected:', `${pool.tokenA}/${pool.tokenB}`
    )
  }

  return {
    isReversed: isReversedOrder,
    reservesX: pool.reservesA,  // X-axis always shows Token A
    reservesY: pool.reservesB,  // Y-axis always shows Token B
  }
}
