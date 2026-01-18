import React, { useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ComposedChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { getCanonicalPool, getCanonicalOrientation, type CanonicalPoolPair } from '../constants/pool-config'
import { type PoolWithAddress } from '../hooks/use-pools'
import { reservesToUiAmount } from '@/lib/utils'

interface Token {
  symbol: string
  name: string
  mint: string
  decimals: number
}

interface BondingCurveGraphProps {
  fromToken: Token
  toToken: Token
  fromAmount: string
  toAmount: string
  mode: 'swap' | 'liquidity' | 'other'
  liquidityMode: 'add' | 'remove'
  selectedPool?: PoolWithAddress | null
  tokenADecimals?: number
  tokenBDecimals?: number
  liquiditySlippage?: number
}

function truncateAddress(address: string, chars = 4): string {
  if (address.length <= chars * 2 + 3) return address
  return `${address.slice(0, chars)}...${address.slice(-chars)}`
}

// Canonical pool data type for internal use
interface CanonicalPoolData {
  pool: CanonicalPoolPair
  isReversed: boolean      // true if UI shows B→A instead of A→B
  tokenA: string           // X-axis token symbol
  tokenB: string           // Y-axis token symbol
  reservesX: number        // Token A reserves (X-axis)
  reservesY: number        // Token B reserves (Y-axis)
  k: number                // Constant product (x * y)
}

export const BondingCurveGraph = React.memo(function BondingCurveGraph({
  fromToken,
  toToken,
  fromAmount,
  toAmount,
  mode,
  liquidityMode,
  selectedPool,
  tokenADecimals = 9,
  tokenBDecimals = 9,
  liquiditySlippage = 0.5,
}: BondingCurveGraphProps) {
  // Helper to truncate mint address for display
  const truncateMint = (mint: string) => `${mint.slice(0, 4)}...${mint.slice(-4)}`

  // Display symbols - use actual pool mints when selected, otherwise props token symbols
  const tokenASymbol = selectedPool
    ? truncateMint(String(selectedPool.data.tokenAMint))
    : fromToken.symbol

  const tokenBSymbol = selectedPool
    ? truncateMint(String(selectedPool.data.tokenBMint))
    : toToken.symbol

  // Check if this is a zero-liquidity pool (first deposit)
  // Check actual reserves instead of kLast - if both are 0, pool has no liquidity
  const isZeroLiquidityPool = useMemo(() => {
    if (!selectedPool) return false
    const reserveA = Number(selectedPool.data.tokenAReserves)
    const reserveB = Number(selectedPool.data.tokenBReserves)
    return reserveA === 0 && reserveB === 0
  }, [selectedPool])

  // Use real pool data when selectedPool is provided with non-zero reserves
  // Fall back to canonical mock data when no pool selected or zero reserves
  const canonicalPoolData = useMemo((): CanonicalPoolData | null => {
    // Use real on-chain data when a pool is selected
    if (selectedPool) {
      // Convert raw reserves to UI amounts using token decimals
      const reserveA = reservesToUiAmount(selectedPool.data.tokenAReserves, tokenADecimals)
      const reserveB = reservesToUiAmount(selectedPool.data.tokenBReserves, tokenBDecimals)
      const tokenAMint = String(selectedPool.data.tokenAMint)
      const tokenBMint = String(selectedPool.data.tokenBMint)
      // Use kLast from chain (it's stored in raw form, need to adjust for decimals)
      const kLastRaw = Number(selectedPool.data.kLast)

      console.log('=== Pool Reserves Debug ===')
      console.log('selectedPool:', selectedPool.address)
      console.log('Full pool data:', selectedPool.data)
      console.log('tokenAMint:', selectedPool.data.tokenAMint)
      console.log('tokenBMint:', selectedPool.data.tokenBMint)
      console.log('tokenAAccount:', selectedPool.data.tokenAAccount)
      console.log('tokenBAccount:', selectedPool.data.tokenBAccount)
      console.log('Raw tokenAReserves:', selectedPool.data.tokenAReserves)
      console.log('Raw tokenBReserves:', selectedPool.data.tokenBReserves)
      console.log('UI reserveA:', reserveA)
      console.log('UI reserveB:', reserveB)
      console.log('kLast (raw):', kLastRaw)
      console.log('mode:', mode)
      console.log('===========================')

      // Handle zero-liquidity case
      if (reserveA === 0 && reserveB === 0) {
        return {
          pool: {
            poolKey: `${truncateAddress(tokenAMint)}-${truncateAddress(tokenBMint)}`,
            tokenA: truncateAddress(tokenAMint),
            tokenB: truncateAddress(tokenBMint),
            tokenAMint,
            tokenBMint,
            reservesA: 0,
            reservesB: 0,
          },
          isReversed: false,
          tokenA: truncateAddress(tokenAMint),
          tokenB: truncateAddress(tokenBMint),
          reservesX: 0,
          reservesY: 0,
          k: 0,
        }
      }

      // k for the UI should be in UI units (reserveA_ui * reserveB_ui)
      const uiK = reserveA * reserveB

      return {
        pool: {
          poolKey: `${truncateAddress(tokenAMint)}-${truncateAddress(tokenBMint)}`,
          tokenA: truncateAddress(tokenAMint),
          tokenB: truncateAddress(tokenBMint),
          tokenAMint,
          tokenBMint,
          reservesA: reserveA,
          reservesB: reserveB,
        },
        isReversed: false,
        tokenA: truncateAddress(tokenAMint),
        tokenB: truncateAddress(tokenBMint),
        reservesX: reserveA,
        reservesY: reserveB,
        k: uiK,
      }
    }

    // For swap mode or no selected pool, use canonical mock data
    const pool = getCanonicalPool(fromToken.symbol, toToken.symbol)
    if (!pool) {
      return null
    }

    // Determine if the swap UI is showing tokens in reversed order
    const orientation = getCanonicalOrientation(pool, fromToken.symbol, toToken.symbol)

    return {
      pool,
      isReversed: orientation.isReversed,
      tokenA: pool.tokenA,
      tokenB: pool.tokenB,
      reservesX: orientation.reservesX,
      reservesY: orientation.reservesY,
      k: orientation.reservesX * orientation.reservesY,
    }
  }, [fromToken.symbol, toToken.symbol, selectedPool, mode, tokenADecimals, tokenBDecimals])

  // Calculate post-swap reserves or post-liquidity reserves based on mode
  const swapPreview = useMemo(() => {
    if (!fromAmount || !canonicalPoolData) return null

    const inputAmount = parseFloat(fromAmount)
    if (isNaN(inputAmount) || inputAmount <= 0) return null

    if (mode === 'swap') {
      // Swap mode: reserves slide along curve
      const { reservesX, reservesY, isReversed } = canonicalPoolData
      const inputWithFee = inputAmount * 0.997 // 0.3% fee

      if (isReversed) {
        // UI shows B→A (e.g., USDC→SOL)
        // Input goes into Y reserve, output comes from X reserve
        // Anchor AMM formula: output = (reserve_out * input) / (reserve_in + input)
        const output = (reservesX * inputWithFee) / (reservesY + inputWithFee)
        const newY = reservesY + inputWithFee
        const newX = reservesX - output

        // Calculate slippage: difference between expected and actual output
        const currentPrice = reservesX / reservesY  // SOL per USDC
        const expectedOutput = inputWithFee * currentPrice
        const slippage = ((output - expectedOutput) / expectedOutput) * 100

        return {
          x: newX,  // Still in canonical coordinates
          y: newY,
          output,
          priceImpact: ((newX / newY) / (reservesX / reservesY) - 1) * 100,
          newK: newX * newY, // Slightly larger k due to fees
          slippage,
        }
      } else {
        // UI shows A→B (e.g., SOL→USDC)
        // Input goes into X reserve, output comes from Y reserve
        // Anchor AMM formula: output = (reserve_out * input) / (reserve_in + input)
        const output = (reservesY * inputWithFee) / (reservesX + inputWithFee)
        const newX = reservesX + inputWithFee
        const newY = reservesY - output

        // Calculate slippage: difference between expected and actual output
        const currentPrice = reservesY / reservesX  // USDC per SOL
        const expectedOutput = inputWithFee * currentPrice
        const slippage = ((output - expectedOutput) / expectedOutput) * 100

        return {
          x: newX,
          y: newY,
          output,
          priceImpact: ((newY / newX) / (reservesY / reservesX) - 1) * 100,
          newK: newX * newY, // Slightly larger k due to fees
          slippage,
        }
      }
    } else {
      // Liquidity mode
      const toAmountNum = parseFloat(toAmount)
      if (isNaN(toAmountNum) || toAmountNum <= 0) return null

      if (liquidityMode === 'add') {
        // Add liquidity: both reserves increase proportionally
        const newX = canonicalPoolData.reservesX + inputAmount
        const newY = canonicalPoolData.reservesY + toAmountNum
        const newK = newX * newY

        // Calculate min amounts based on liquidity slippage
        const slippageMultiplier = (100 - liquiditySlippage) / 100
        const tokenAMin = inputAmount * slippageMultiplier
        const tokenBMin = toAmountNum * slippageMultiplier

        return {
          x: newX,
          y: newY,
          output: toAmountNum,
          priceImpact: 0,
          newK: newK,
          slippage: liquiditySlippage,
          tokenAMin,
          tokenBMin,
        }
      } else {
        // Remove liquidity: both reserves decrease proportionally
        const newX = canonicalPoolData.reservesX - inputAmount
        const newY = canonicalPoolData.reservesY - toAmountNum
        const newK = newX * newY

        return {
          x: newX,
          y: newY,
          output: toAmountNum,
          priceImpact: 0,
          newK: newK,
          slippage: 0,
        }
      }
    }
  }, [fromAmount, toAmount, canonicalPoolData, mode, liquidityMode, liquiditySlippage])

  // Generate curve points - SAME LOGIC AS LIQUIDITY CURVE
  const curveData = useMemo(() => {
    if (!canonicalPoolData) return []

    // Guard against zero reserves (would cause division by zero / infinite loop)
    if (canonicalPoolData.reservesX === 0 || canonicalPoolData.reservesY === 0 || canonicalPoolData.k === 0) {
      return []
    }

    const points = []

    // Use the EXACT SAME range calculation as liquidity curve
    const baseX = canonicalPoolData.reservesX
    const reserveRatio = canonicalPoolData.reservesY / canonicalPoolData.reservesX

    // Extra guard against invalid ratio
    if (!isFinite(reserveRatio) || reserveRatio <= 0) {
      return []
    }

    const xRangeStart = reserveRatio > 100 ? baseX * 0.1 : baseX * 0.2
    const xRangeEnd = reserveRatio > 100 ? baseX * 3.0 : baseX * 2.0

    const numPoints = 100
    const step = (xRangeEnd - xRangeStart) / numPoints

    // Guard against invalid step
    if (!isFinite(step) || step <= 0) {
      return []
    }

    for (let x = xRangeStart; x <= xRangeEnd; x += step) {
      const y = canonicalPoolData.k / x
      if (isFinite(y) && y > 0) {
        points.push({ x, y })
      }
    }

    return points
  }, [canonicalPoolData])

  // Find the single closest curve point to current reserves (for dot rendering)
  const closestCurvePoint = useMemo(() => {
    if (!canonicalPoolData || curveData.length === 0 || mode !== 'swap') return null

    return curveData.reduce((prev, curr) => {
      const prevDist = Math.abs(prev.x - canonicalPoolData.reservesX)
      const currDist = Math.abs(curr.x - canonicalPoolData.reservesX)
      return currDist < prevDist ? curr : prev
    })
  }, [canonicalPoolData, curveData, mode])

  // Generate new curve for ALL modes (swap, add liquidity, remove liquidity) using SAME smart range as main curve
  const liquidityCurveData = useMemo(() => {
    if (!swapPreview || !canonicalPoolData) return []

    // Guard against zero reserves (would cause division by zero / infinite loop)
    if (canonicalPoolData.reservesX === 0 || canonicalPoolData.reservesY === 0) {
      return []
    }

    const points = []
    const newK = swapPreview.newK

    // Guard against zero/invalid newK
    if (!newK || newK <= 0 || !isFinite(newK)) {
      return []
    }

    // Use the EXACT SAME range calculation as main curve
    const baseX = canonicalPoolData.reservesX
    const reserveRatio = canonicalPoolData.reservesY / canonicalPoolData.reservesX

    // Extra guard against invalid ratio
    if (!isFinite(reserveRatio) || reserveRatio <= 0) {
      return []
    }

    const xRangeStart = reserveRatio > 100 ? baseX * 0.1 : baseX * 0.2
    const xRangeEnd = reserveRatio > 100 ? baseX * 3.0 : baseX * 2.0

    const numPoints = 100
    const step = (xRangeEnd - xRangeStart) / numPoints

    // Guard against invalid step
    if (!isFinite(step) || step <= 0) {
      return []
    }

    for (let x = xRangeStart; x <= xRangeEnd; x += step) {
      const y = newK / x
      if (isFinite(y) && y > 0) {
        points.push({ x, y })
      }
    }

    return points
  }, [swapPreview, canonicalPoolData])

  // Find the single closest point on secondary curve for preview dot (swap mode only)
  const closestPreviewPoint = useMemo(() => {
    if (mode !== 'swap' || !swapPreview || liquidityCurveData.length === 0) return null

    return liquidityCurveData.reduce((prev, curr) => {
      const prevDist = Math.abs(prev.x - swapPreview.x)
      const currDist = Math.abs(curr.x - swapPreview.x)
      return currDist < prevDist ? curr : prev
    })
  }, [mode, swapPreview, liquidityCurveData])

  // Calculate X domain - the curve data already includes the full smart range
  const xDomain = useMemo((): [(dataMin: number) => number, (dataMax: number) => number] => {
    // The curve data already includes the full range
    const allX = curveData.map(p => p.x)

    if (allX.length === 0 || !canonicalPoolData) {
      return [() => 0, () => canonicalPoolData ? canonicalPoolData.reservesX * 2 : 10000]
    }

    const min = Math.min(...allX)
    const max = Math.max(...allX)

    // Small padding to prevent dots from touching edges
    return [
      () => min * 0.95,  // 5% padding on left
      () => max * 1.05   // 5% padding on right
    ]
  }, [curveData, canonicalPoolData])

  const yDomain = useMemo((): [(dataMin: number) => number, (dataMax: number) => number] => {
    // Include both curves for proper Y scaling (ALL modes now have secondary curve)
    const allY = [
      ...curveData.map(p => p.y),
      ...liquidityCurveData.map(p => p.y)
    ]

    if (allY.length === 0 || !canonicalPoolData) {
      return [() => 0, () => canonicalPoolData ? canonicalPoolData.reservesY * 2 : 1000000]
    }

    const min = Math.min(...allY)
    const max = Math.max(...allY)

    // Small padding to prevent dots from touching edges
    return [
      () => min * 0.95,  // 5% padding on bottom
      () => max * 1.05   // 5% padding on top
    ]
  }, [curveData, liquidityCurveData, canonicalPoolData])

  // Format large numbers as 1.5M, 7.3M, etc.
  const formatAxisTick = (value: number): string => {
    if (value >= 1_000_000) {
      return `${(value / 1_000_000).toFixed(1)}M`
    } else if (value >= 1_000) {
      return `${(value / 1_000).toFixed(1)}K`
    }
    return value.toFixed(0)
  }

  // Custom tooltip to show (x, y) coordinates
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div
          style={{
            backgroundColor: 'rgb(15, 18, 25)',
            border: '1px solid rgba(0, 255, 170, 0.3)',
            borderRadius: '0',
            padding: '8px 12px',
            fontFamily: 'var(--font-mono)',
          }}
        >
          <p style={{ color: 'rgba(0, 255, 170, 0.9)', fontSize: 11, margin: 0 }}>
            ({formatAxisTick(data.x)}, {formatAxisTick(data.y)})
          </p>
        </div>
      )
    }
    return null
  }

  // Handle case when pool is not found
  if (!canonicalPoolData) {
    return (
      <div className="relative bg-[rgb(var(--cyber-bg-card))] border-2 border-[rgb(var(--neon-green))]/15 rounded-none p-6 shadow-[0_0_40px_rgba(0,255,170,0.1)]">
        {/* Corner brackets */}
        <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[rgb(var(--neon-green))]"></div>
        <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[rgb(var(--neon-green))]"></div>
        <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[rgb(var(--neon-green))]"></div>
        <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[rgb(var(--neon-green))]"></div>

        <div className="relative z-10 mb-4">
          <h3 className="text-[rgb(var(--neon-green))] font-display-cyber font-bold text-lg tracking-wider">
            POOL: {tokenASymbol}/{tokenBSymbol}
          </h3>
        </div>
        <div className="relative z-10 text-center py-8">
          <p className="text-[rgb(var(--neon-green))]/70 text-sm font-mono-cyber">
            NO_POOL_EXISTS: {tokenASymbol}/{tokenBSymbol}
          </p>
          <p className="text-[rgb(var(--neon-green))]/50 text-xs mt-2 font-mono-cyber">
            SELECT_DIFFERENT_PAIR
          </p>
        </div>
      </div>
    )
  }

  // Handle zero-liquidity pool (first deposit sets the price ratio)
  if (isZeroLiquidityPool && mode === 'liquidity') {
    return (
      <div className="relative bg-[rgb(var(--cyber-bg-card))] border-2 border-[rgb(var(--neon-cyan))]/30 rounded-none p-6 shadow-[0_0_40px_rgba(0,255,255,0.1)]">
        {/* Corner brackets - cyan for initialization */}
        <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[rgb(var(--neon-cyan))]"></div>
        <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[rgb(var(--neon-cyan))]"></div>
        <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[rgb(var(--neon-cyan))]"></div>
        <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[rgb(var(--neon-cyan))]"></div>

        {/* Animated grid background */}
        <div
          className="absolute inset-0 pointer-events-none opacity-20"
          style={{
            backgroundImage: `
              repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0, 255, 255, 0.05) 2px, rgba(0, 255, 255, 0.05) 4px),
              repeating-linear-gradient(90deg, rgba(0,255,255,0.05) 0px, transparent 1px, transparent 40px)
            `
          }}
        ></div>

        {/* Header */}
        <div className="relative z-10 mb-4">
          <h3 className="text-[rgb(var(--neon-cyan))] font-display-cyber font-bold text-lg tracking-wider">
            POOL: {canonicalPoolData.pool.poolKey.toUpperCase()}
          </h3>
          <div className="flex items-center gap-2 mt-2">
            <div className="w-2 h-2 bg-[rgb(var(--neon-cyan))] rounded-full animate-pulse"></div>
            <span className="font-mono-cyber text-xs text-[rgb(var(--neon-cyan))] tracking-widest">
              AWAITING_INITIALIZATION
            </span>
          </div>
        </div>

        {/* Visual placeholder for empty curve */}
        <div className="relative z-10 h-[300px] flex flex-col items-center justify-center border border-[rgb(var(--neon-cyan))]/20 bg-[rgb(var(--cyber-bg-elevated))]/30">
          {/* Animated coordinate system hint */}
          <div className="relative w-48 h-48 opacity-40">
            {/* X axis */}
            <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-[rgb(var(--neon-cyan))]/50 via-[rgb(var(--neon-cyan))] to-[rgb(var(--neon-cyan))]/50"></div>
            {/* Y axis */}
            <div className="absolute top-0 bottom-0 left-0 w-px bg-gradient-to-b from-[rgb(var(--neon-cyan))]/50 via-[rgb(var(--neon-cyan))] to-[rgb(var(--neon-cyan))]/50"></div>
            {/* Dashed curve placeholder */}
            <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              <path
                d="M 5 95 Q 15 30, 50 15 T 95 5"
                fill="none"
                stroke="rgb(var(--neon-cyan))"
                strokeWidth="2"
                strokeDasharray="4 4"
                className="animate-pulse"
              />
            </svg>
          </div>

          <div className="mt-6 text-center">
            <p className="text-[rgb(var(--neon-cyan))] text-sm font-mono-cyber font-bold">
              NO_LIQUIDITY_CURVE
            </p>
            <p className="text-white/50 text-xs font-mono-cyber mt-2 max-w-xs">
              Your first deposit will create the bonding curve.
              The ratio of tokens sets the initial price.
            </p>
          </div>
        </div>

        {/* Token Info Cards */}
        <div className="relative z-10 mt-4 grid grid-cols-2 gap-3">
          <div className="p-3 border border-[rgb(var(--neon-cyan))]/20 bg-[rgb(var(--neon-cyan))]/5">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[rgb(var(--neon-cyan))] to-[rgb(var(--neon-violet))] flex items-center justify-center text-[rgb(var(--cyber-bg-deep))] text-[10px] font-bold">
                A
              </div>
              <span className="text-[rgb(var(--neon-cyan))]/70 font-mono-cyber text-xs">{canonicalPoolData.tokenA}</span>
            </div>
            <div className="text-white font-mono-cyber text-lg font-bold">0</div>
          </div>

          <div className="p-3 border border-[rgb(var(--neon-violet))]/20 bg-[rgb(var(--neon-violet))]/5">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[rgb(var(--neon-violet))] to-[rgb(var(--neon-pink))] flex items-center justify-center text-[rgb(var(--cyber-bg-deep))] text-[10px] font-bold">
                B
              </div>
              <span className="text-[rgb(var(--neon-violet))]/70 font-mono-cyber text-xs">{canonicalPoolData.tokenB}</span>
            </div>
            <div className="text-white font-mono-cyber text-lg font-bold">0</div>
          </div>
        </div>

        {/* First deposit hint */}
        <div className="relative z-10 mt-4 p-3 border border-dashed border-[rgb(var(--neon-cyan))]/30 bg-[rgb(var(--neon-cyan))]/5">
          <div className="flex items-start gap-3">
            <div className="text-[rgb(var(--neon-cyan))] text-lg">⚡</div>
            <div>
              <p className="text-[rgb(var(--neon-cyan))] font-mono-cyber text-xs font-bold">FIRST_DEPOSIT_PRIVILEGE</p>
              <p className="text-white/60 font-mono-cyber text-[10px] mt-1">
                You set the initial price. k = token_a × token_b
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="relative bg-[rgb(var(--cyber-bg-card))] border-2 border-[rgb(var(--neon-green))]/15 rounded-none p-6 shadow-[0_0_40px_rgba(0,255,170,0.1)]">
      {/* Corner brackets */}
      <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[rgb(var(--neon-green))]"></div>
      <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[rgb(var(--neon-green))]"></div>
      <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[rgb(var(--neon-green))]"></div>
      <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[rgb(var(--neon-green))]"></div>

      {/* Scanline Effect */}
      <div className="absolute inset-0 pointer-events-none opacity-30">
        <div className="absolute w-full h-0.5 bg-gradient-to-r from-transparent via-[rgb(var(--neon-green))]/30 to-transparent animate-scanline"></div>
      </div>

      {/* Grid Background */}
      <div
        className="absolute inset-0 pointer-events-none opacity-10"
        style={{
          backgroundImage: `
            repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0, 255, 170, 0.03) 2px, rgba(0, 255, 170, 0.03) 4px),
            repeating-linear-gradient(90deg, rgba(0,255,170,0.03) 0px, transparent 1px, transparent 40px)
          `
        }}
      ></div>
      {/* Header */}
      <div className="relative z-10 mb-4">
        <h3 className="text-[rgb(var(--neon-green))] font-display-cyber font-bold text-lg tracking-wider">
          POOL: {canonicalPoolData.pool.poolKey.toUpperCase()}
        </h3>
      </div>

      {/* Recharts Graph */}
      <ResponsiveContainer width="100%" height={400}>
        <ComposedChart data={curveData} margin={{ top: 10, right: 30, left: 70, bottom: 25 }}>
          {/* Grid */}
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 255, 170, 0.15)" strokeWidth={1} />

          {/* Axes */}
          <XAxis
            id="0"
            dataKey="x"
            domain={xDomain}
            stroke="rgba(0, 255, 170, 0.5)"
            tick={{ fill: 'rgba(0, 255, 170, 0.7)', fontSize: 11, fontFamily: 'var(--font-mono)' }}
            tickFormatter={formatAxisTick}
            label={{
              value: `${canonicalPoolData?.tokenA || 'Token A'} Reserve`,
              position: 'insideBottom',
              offset: -5,
              style: { fill: 'rgba(0, 255, 170, 0.8)', fontSize: 12, fontFamily: 'var(--font-mono)' },
            }}
          />
          <YAxis
            id="0"
            dataKey="y"
            domain={yDomain}
            stroke="rgba(0, 255, 170, 0.5)"
            tick={{ fill: 'rgba(0, 255, 170, 0.7)', fontSize: 11, fontFamily: 'var(--font-mono)' }}
            tickFormatter={formatAxisTick}
            label={{
              value: `${canonicalPoolData?.tokenB || 'Token B'} Reserve`,
              angle: -90,
              position: 'insideLeft',
              style: { fill: 'rgba(0, 255, 170, 0.8)', fontSize: 12, fontFamily: 'var(--font-mono)' },
            }}
          />

          {/* Tooltip */}
          <Tooltip content={<CustomTooltip />} />

          {/* Main bonding curve - natural for proper hyperbola shape */}
          <Line
            type="natural"
            dataKey="y"
            stroke="url(#curve-gradient)"
            strokeWidth={3}
            dot={(props: any) => {
              // Only render dot if this is the exact closest point
              if (!closestCurvePoint) return null

              // Check if this point is the closest point (exact match)
              if (props.payload.x !== closestCurvePoint.x || props.payload.y !== closestCurvePoint.y) {
                return null
              }

              // Render the single dot
              return (
                <circle
                  cx={props.cx}
                  cy={props.cy}
                  r={6}
                  fill="cyan"
                  stroke="white"
                  strokeWidth={2}
                  style={{ filter: 'drop-shadow(0 0 8px rgba(0, 255, 255, 0.8))' }}
                />
              )
            }}
            isAnimationActive={false}
            animationDuration={0}
          />

          {/* Secondary curve (dashed) - shows new k position for ALL modes */}
          {liquidityCurveData.length > 0 && (
            <Line
              data={liquidityCurveData}
              type="natural"
              dataKey="y"
              stroke={
                mode === 'swap'
                  ? 'url(#swap-curve-gradient)'
                  : liquidityMode === 'add'
                    ? 'url(#add-curve-gradient)'
                    : 'url(#remove-curve-gradient)'
              }
              strokeWidth={3}
              strokeDasharray="8 4"
              dot={(props: any) => {
                // Only render preview dot in swap mode
                if (!closestPreviewPoint) return null

                // Check if this point is the closest point (exact match)
                if (props.payload.x !== closestPreviewPoint.x || props.payload.y !== closestPreviewPoint.y) {
                  return null
                }

                // Render the preview dot (pink to match swap curve)
                return (
                  <circle
                    cx={props.cx}
                    cy={props.cy}
                    r={5}
                    fill="#FF1493"
                    stroke="#FF69B4"
                    strokeWidth={2}
                    style={{ filter: 'drop-shadow(0 0 8px #FF1493)' }}
                  />
                )
              }}
              isAnimationActive={false}
              animationDuration={0}
            />
          )}

          {/* Current price dot is now rendered via Line component's dot prop above */}

          {/* SVG Defs for gradients */}
          <defs>
            <linearGradient id="curve-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#00FFFF" stopOpacity={0.9} />
              <stop offset="100%" stopColor="#00CED1" stopOpacity={0.9} />
            </linearGradient>

            {/* Swap - Pink gradient */}
            <linearGradient id="swap-curve-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FF1493" stopOpacity={0.8} />
              <stop offset="100%" stopColor="#EC4899" stopOpacity={0.8} />
            </linearGradient>

            {/* Add Liquidity - Violet gradient */}
            <linearGradient id="add-curve-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#A855F7" stopOpacity={0.8} />
              <stop offset="100%" stopColor="#C084FC" stopOpacity={0.8} />
            </linearGradient>

            {/* Remove Liquidity - Orange gradient */}
            <linearGradient id="remove-curve-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F97316" stopOpacity={0.8} />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity={0.8} />
            </linearGradient>
          </defs>
        </ComposedChart>
      </ResponsiveContainer>

      {/* Pool Stats Section - Card Layout */}
      <div className="relative z-10 mt-4 grid grid-cols-2 gap-3">
        {/* Token A Reserves Card */}
        <div className="p-3 border border-[rgb(var(--neon-green))]/20 bg-[rgb(var(--neon-green))]/5">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[rgb(var(--neon-green))] to-[rgb(var(--neon-cyan))] flex items-center justify-center text-[rgb(var(--cyber-bg-deep))] text-[10px] font-bold">
              {canonicalPoolData?.tokenA[0] || 'A'}
            </div>
            <span className="text-[rgb(var(--neon-green))]/70 font-mono-cyber text-xs">{canonicalPoolData?.tokenA}</span>
          </div>
          <div className="text-white font-mono-cyber text-lg font-bold">
            {canonicalPoolData?.reservesX.toLocaleString() || '0'}
          </div>
        </div>

        {/* Token B Reserves Card */}
        <div className="p-3 border border-[rgb(var(--neon-cyan))]/20 bg-[rgb(var(--neon-cyan))]/5">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[rgb(var(--neon-cyan))] to-[rgb(var(--neon-purple))] flex items-center justify-center text-[rgb(var(--cyber-bg-deep))] text-[10px] font-bold">
              {canonicalPoolData?.tokenB[0] || 'B'}
            </div>
            <span className="text-[rgb(var(--neon-cyan))]/70 font-mono-cyber text-xs">{canonicalPoolData?.tokenB}</span>
          </div>
          <div className="text-white font-mono-cyber text-lg font-bold">
            {canonicalPoolData?.reservesY.toLocaleString() || '0'}
          </div>
        </div>

        {/* Price Card */}
        <div className="p-3 border border-[rgb(var(--neon-green))]/20 bg-[rgb(var(--cyber-bg-elevated))]">
          <div className="text-[rgb(var(--neon-green))]/60 font-mono-cyber text-[10px] tracking-wider mb-1">PRICE</div>
          <div className="text-white font-mono-cyber text-base font-bold">
            {canonicalPoolData ? (canonicalPoolData.reservesY / canonicalPoolData.reservesX).toFixed(2) : '0.00'}
          </div>
          <div className="text-[rgb(var(--neon-green))]/50 font-mono-cyber text-[10px]">
            {canonicalPoolData?.tokenB}/{canonicalPoolData?.tokenA}
          </div>
        </div>

        {/* Constant k Card - Show kLast from chain when available */}
        <div className="p-3 border border-[rgb(var(--neon-green))]/20 bg-[rgb(var(--cyber-bg-elevated))]">
          <div className="text-[rgb(var(--neon-green))]/60 font-mono-cyber text-[10px] tracking-wider mb-1">CONSTANT K</div>
          <div className="text-white font-mono-cyber text-sm font-bold truncate">
            {selectedPool
              ? Number(selectedPool.data.kLast).toLocaleString(undefined, { maximumFractionDigits: 0 })
              : canonicalPoolData?.k.toLocaleString(undefined, { maximumFractionDigits: 0 }) || '0'}
          </div>
        </div>
      </div>

      {/* Swap/Liquidity Preview Card - hidden in 'other' mode (sync/skim) */}
      <AnimatePresence>
        {swapPreview && mode !== 'other' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            className={`relative z-10 mt-3 p-4 rounded-none border-2 font-mono-cyber ${
              mode === 'swap'
                ? 'border-[rgb(var(--neon-pink))]/40 bg-[rgb(var(--neon-pink))]/5'
                : liquidityMode === 'add'
                  ? 'border-[rgb(var(--neon-violet))]/40 bg-[rgb(var(--neon-violet))]/5'
                  : 'border-[rgb(var(--neon-orange))]/40 bg-[rgb(var(--neon-orange))]/5'
            }`}
          >
            <div className="text-sm space-y-2">
              <div
                className={`font-semibold text-base mb-2 ${
                  mode === 'swap'
                    ? 'text-pink-300'
                    : liquidityMode === 'add'
                      ? 'text-violet-300'
                      : 'text-orange-300'
                }`}
              >
                {mode === 'swap'
                  ? 'SWAP PREVIEW'
                  : liquidityMode === 'add'
                    ? 'ADD LIQUIDITY PREVIEW'
                    : 'REMOVE LIQUIDITY PREVIEW'}
              </div>

              {/* Delta X */}
              <div
                className={`flex justify-between ${
                  mode === 'swap'
                    ? 'text-pink-300'
                    : liquidityMode === 'add'
                      ? 'text-violet-300'
                      : 'text-orange-300'
                }`}
              >
                <span>
                  {tokenASymbol} ({mode === 'swap' || liquidityMode === 'add' ? 'in' : 'out'})
                </span>
                <span className="font-bold">
                  {mode === 'swap' || liquidityMode === 'add' ? '+' : '-'}
                  {parseFloat(fromAmount).toLocaleString(undefined, { maximumFractionDigits: 4 })}
                </span>
              </div>

              {/* Delta Y */}
              <div
                className={`flex justify-between ${
                  mode === 'swap'
                    ? 'text-pink-300'
                    : liquidityMode === 'add'
                      ? 'text-violet-300'
                      : 'text-orange-300'
                }`}
              >
                <span>
                  {tokenBSymbol} ({mode === 'swap' ? 'out' : liquidityMode === 'add' ? 'in' : 'out'})
                </span>
                <span className="font-bold">
                  {mode === 'swap' ? '-' : liquidityMode === 'add' ? '+' : '-'}
                  {swapPreview.output.toLocaleString(undefined, { maximumFractionDigits: 4 })}
                </span>
              </div>

              <div
                className={`border-t my-2 ${
                  mode === 'swap'
                    ? 'border-pink-500/30'
                    : liquidityMode === 'add'
                      ? 'border-violet-500/30'
                      : 'border-orange-500/30'
                }`}
              ></div>

              {/* New k value */}
              <div
                className={`flex justify-between text-xs ${
                  mode === 'swap'
                    ? 'text-pink-300/70'
                    : liquidityMode === 'add'
                      ? 'text-violet-300/70'
                      : 'text-orange-300/70'
                }`}
              >
                <span>New k:</span>
                <span>{swapPreview.newK.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
              </div>

              {/* Show k change or slippage */}
              <div
                className={`flex justify-between text-xs ${
                  mode === 'swap'
                    ? 'text-pink-300/70'
                    : liquidityMode === 'add'
                      ? 'text-violet-300/70'
                      : 'text-orange-300/70'
                }`}
              >
                <span>{mode === 'swap' ? 'Price Impact' : 'k Change'}:</span>
                <span className={
                  mode === 'swap'
                    ? (swapPreview.priceImpact < 0 ? 'text-red-400' : 'text-green-400')
                    : (canonicalPoolData && swapPreview.newK > canonicalPoolData.k ? 'text-violet-400' : 'text-orange-400')
                }>
                  {mode === 'swap'
                    ? `${swapPreview.priceImpact.toFixed(2)}%`
                    : canonicalPoolData
                      ? `${((swapPreview.newK - canonicalPoolData.k) / canonicalPoolData.k * 100).toFixed(2)}%`
                      : '0.00%'
                  }
                </span>
              </div>

              {/* Slippage info for liquidity add mode */}
              {mode === 'liquidity' && liquidityMode === 'add' && swapPreview.tokenAMin !== undefined && (
                <>
                  <div
                    className="border-t my-2 border-violet-500/30"
                  ></div>
                  <div className="flex justify-between text-xs text-violet-300/70">
                    <span>Slippage Tolerance:</span>
                    <span className="text-violet-400">{liquiditySlippage}%</span>
                  </div>
                  <div className="flex justify-between text-xs text-violet-300/70">
                    <span>Min {tokenASymbol}:</span>
                    <span>{swapPreview.tokenAMin.toLocaleString(undefined, { maximumFractionDigits: tokenADecimals })}</span>
                  </div>
                  <div className="flex justify-between text-xs text-violet-300/70">
                    <span>Min {tokenBSymbol}:</span>
                    <span>{swapPreview.tokenBMin.toLocaleString(undefined, { maximumFractionDigits: tokenBDecimals })}</span>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  )
})
