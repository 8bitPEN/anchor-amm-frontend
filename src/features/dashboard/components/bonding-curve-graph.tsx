import React, { useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ComposedChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { getCanonicalPool, getCanonicalOrientation, type CanonicalPoolPair } from '../constants/pool-config'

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
  mode: 'swap' | 'liquidity'
  liquidityMode: 'add' | 'remove'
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
}: BondingCurveGraphProps) {
  // Look up canonical pool and determine orientation
  const canonicalPoolData = useMemo((): CanonicalPoolData | null => {
    // Look up the canonical pool definition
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
  }, [fromToken.symbol, toToken.symbol])

  // Calculate post-swap reserves or post-liquidity reserves based on mode
  const swapPreview = useMemo(() => {
    if (!fromAmount || !canonicalPoolData) return null

    const inputAmount = parseFloat(fromAmount)
    if (isNaN(inputAmount) || inputAmount <= 0) return null

    if (mode === 'swap') {
      // Swap mode: reserves slide along curve
      const { reservesX, reservesY, k, isReversed } = canonicalPoolData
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

        return {
          x: newX,
          y: newY,
          output: toAmountNum,
          priceImpact: 0,
          newK: newK,
          slippage: 0,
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
  }, [fromAmount, toAmount, canonicalPoolData, mode, liquidityMode])

  // Generate curve points - SAME LOGIC AS LIQUIDITY CURVE
  const curveData = useMemo(() => {
    if (!canonicalPoolData) return []

    const points = []

    // Use the EXACT SAME range calculation as liquidity curve
    const baseX = canonicalPoolData.reservesX
    const reserveRatio = canonicalPoolData.reservesY / canonicalPoolData.reservesX

    const xRangeStart = reserveRatio > 100 ? baseX * 0.1 : baseX * 0.2
    const xRangeEnd = reserveRatio > 100 ? baseX * 3.0 : baseX * 2.0

    const numPoints = 200
    const step = (xRangeEnd - xRangeStart) / numPoints

    for (let x = xRangeStart; x <= xRangeEnd; x += step) {
      const y = canonicalPoolData.k / x
      if (isFinite(y) && y > 0) {
        points.push({ x, y })
      }
    }

    return points
  }, [canonicalPoolData, swapPreview])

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

    const points = []
    const newK = swapPreview.newK

    // Use the EXACT SAME range calculation as main curve
    const baseX = canonicalPoolData.reservesX
    const reserveRatio = canonicalPoolData.reservesY / canonicalPoolData.reservesX

    const xRangeStart = reserveRatio > 100 ? baseX * 0.1 : baseX * 0.2
    const xRangeEnd = reserveRatio > 100 ? baseX * 3.0 : baseX * 2.0

    const numPoints = 200
    const step = (xRangeEnd - xRangeStart) / numPoints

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
            backgroundColor: 'rgba(13, 51, 61, 0.95)',
            border: '1px solid rgba(34, 211, 238, 0.3)',
            borderRadius: '8px',
            padding: '8px 12px',
          }}
        >
          <p style={{ color: 'rgba(34, 211, 238, 0.9)', fontSize: 11, margin: 0 }}>
            ({formatAxisTick(data.x)}, {formatAxisTick(data.y)})
          </p>
        </div>
      )
    }
    return null
  }

  // Handlers for Uniswap-like functions
  const handleSync = () => {
    console.log('Sync reserves')
  }

  const handleSkim = () => {
    console.log('Skim excess tokens')
  }

  // Handle case when pool is not found
  if (!canonicalPoolData) {
    return (
      <div className="backdrop-blur-2xl bg-teal-900/30 border-2 border-cyan-500/40 rounded-3xl p-6">
        <div className="mb-4">
          <h3 className="text-white font-bold text-lg">
            Liquidity Pool: {fromToken.symbol}/{toToken.symbol}
          </h3>
        </div>
        <div className="text-center py-8">
          <p className="text-cyan-300/70 text-sm">
            No pool exists for {fromToken.symbol}/{toToken.symbol}
          </p>
          <p className="text-cyan-300/50 text-xs mt-2">
            Please select a different token pair
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="backdrop-blur-2xl bg-teal-900/30 border-2 border-cyan-500/40 rounded-3xl p-6">
      {/* Header */}
      <div className="mb-4">
        <h3 className="text-white font-bold text-lg">
          Liquidity Pool: {canonicalPoolData.pool.poolKey}
        </h3>
        <p className="text-cyan-300/60 text-xs mt-1">
          Canonical Pair: {canonicalPoolData.tokenA} (A) / {canonicalPoolData.tokenB} (B)
          {canonicalPoolData.isReversed && ' • Reversed in UI'}
        </p>
      </div>

      {/* Reserves Display */}
      <div className="mb-4 space-y-1.5 text-sm">
        <div className="flex justify-between">
          <span className="text-cyan-300/70">Reserves:</span>
        </div>
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center text-white text-[10px] font-bold">
              {canonicalPoolData?.tokenA[0] || 'A'}
            </div>
            <span className="text-cyan-300/90">{canonicalPoolData?.tokenA || 'Token A'} (Token A)</span>
          </div>
          <span className="text-white font-medium">{canonicalPoolData?.reservesX.toLocaleString() || '0'}</span>
        </div>
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-full bg-gradient-to-br from-teal-400 to-green-500 flex items-center justify-center text-white text-[10px] font-bold">
              {canonicalPoolData?.tokenB[0] || 'B'}
            </div>
            <span className="text-cyan-300/90">{canonicalPoolData?.tokenB || 'Token B'} (Token B)</span>
          </div>
          <span className="text-white font-medium">{canonicalPoolData?.reservesY.toLocaleString() || '0'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-cyan-300/70">• k (constant product)</span>
          <span className="text-cyan-400 font-mono text-xs">{canonicalPoolData?.k.toLocaleString() || '0'}</span>
        </div>
      </div>

      {/* Sync/Skim Buttons */}
      <div className="mb-4 flex gap-2">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 500, damping: 25 }}
          onClick={handleSync}
          className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-cyan-500/20 border border-cyan-500/50 text-cyan-300 hover:bg-cyan-500/30 hover:border-cyan-400 transition-spring-fast"
        >
          Sync
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 500, damping: 25 }}
          onClick={handleSkim}
          className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-cyan-500/20 border border-cyan-500/50 text-cyan-300 hover:bg-cyan-500/30 hover:border-cyan-400 transition-spring-fast"
        >
          Skim
        </motion.button>
      </div>

      {/* Recharts Graph */}
      <ResponsiveContainer width="100%" height={400}>
        <ComposedChart data={curveData} margin={{ top: 10, right: 30, left: 70, bottom: 25 }}>
          {/* Grid */}
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(34, 211, 238, 0.15)" strokeWidth={1} />

          {/* Axes */}
          <XAxis
            id="0"
            dataKey="x"
            domain={xDomain}
            stroke="rgba(34, 211, 238, 0.5)"
            tick={{ fill: 'rgba(34, 211, 238, 0.7)', fontSize: 11 }}
            tickFormatter={formatAxisTick}
            label={{
              value: `${canonicalPoolData?.tokenA || 'Token A'} Reserve`,
              position: 'insideBottom',
              offset: -5,
              style: { fill: 'rgba(34, 211, 238, 0.8)', fontSize: 12 },
            }}
          />
          <YAxis
            id="0"
            dataKey="y"
            domain={yDomain}
            stroke="rgba(34, 211, 238, 0.5)"
            tick={{ fill: 'rgba(34, 211, 238, 0.7)', fontSize: 11 }}
            tickFormatter={formatAxisTick}
            label={{
              value: `${canonicalPoolData?.tokenB || 'Token B'} Reserve`,
              angle: -90,
              position: 'insideLeft',
              style: { fill: 'rgba(34, 211, 238, 0.8)', fontSize: 12 },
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

            {/* Add Liquidity - Green gradient */}
            <linearGradient id="add-curve-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#22C55E" stopOpacity={0.8} />
              <stop offset="100%" stopColor="#10B981" stopOpacity={0.8} />
            </linearGradient>

            {/* Remove Liquidity - Red gradient */}
            <linearGradient id="remove-curve-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#EF4444" stopOpacity={0.8} />
              <stop offset="100%" stopColor="#DC2626" stopOpacity={0.8} />
            </linearGradient>
          </defs>
        </ComposedChart>
      </ResponsiveContainer>

      {/* Swap/Liquidity Preview Overlay (when hovering) */}
      <AnimatePresence>
        {swapPreview && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            className={`mt-3 p-3 rounded-lg ${
              mode === 'swap'
                ? 'bg-pink-500/10 border border-pink-500/30'
                : liquidityMode === 'add'
                  ? 'bg-green-500/10 border border-green-500/30'
                  : 'bg-red-500/10 border border-red-500/30'
            }`}
          >
            <div className="text-xs space-y-1.5">
              <div
                className={`font-semibold mb-1 ${
                  mode === 'swap'
                    ? 'text-pink-300'
                    : liquidityMode === 'add'
                      ? 'text-green-300'
                      : 'text-red-300'
                }`}
              >
                {mode === 'swap'
                  ? 'Swap Changes:'
                  : liquidityMode === 'add'
                    ? 'Add Liquidity Changes:'
                    : 'Remove Liquidity Changes:'}
              </div>

              {/* Delta X */}
              <div
                className={`flex justify-between ${
                  mode === 'swap'
                    ? 'text-pink-300'
                    : liquidityMode === 'add'
                      ? 'text-green-300'
                      : 'text-red-300'
                }`}
              >
                <span>
                  Δ{fromToken.symbol} ({mode === 'swap' || liquidityMode === 'add' ? 'added' : 'removed'})
                </span>
                <span className="font-medium">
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
                      ? 'text-green-300'
                      : 'text-red-300'
                }`}
              >
                <span>
                  Δ{toToken.symbol} (
                  {mode === 'swap' ? 'removed' : liquidityMode === 'add' ? 'added' : 'removed'})
                </span>
                <span className="font-medium">
                  {mode === 'swap' ? '-' : liquidityMode === 'add' ? '+' : '-'}
                  {swapPreview.output.toLocaleString(undefined, { maximumFractionDigits: 4 })}
                </span>
              </div>

              <div
                className={`border-t my-1.5 ${
                  mode === 'swap'
                    ? 'border-pink-500/30'
                    : liquidityMode === 'add'
                      ? 'border-green-500/30'
                      : 'border-red-500/30'
                }`}
              ></div>

              {/* New reserves */}
              <div
                className={`flex justify-between text-[10px] ${
                  mode === 'swap'
                    ? 'text-pink-300/80'
                    : liquidityMode === 'add'
                      ? 'text-green-300/80'
                      : 'text-red-300/80'
                }`}
              >
                <span>New reserves:</span>
              </div>
              <div
                className={`flex justify-between text-[10px] ${
                  mode === 'swap'
                    ? 'text-pink-300/80'
                    : liquidityMode === 'add'
                      ? 'text-green-300/80'
                      : 'text-red-300/80'
                }`}
              >
                <span>{fromToken.symbol}:</span>
                <span>{swapPreview.x.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
              </div>
              <div
                className={`flex justify-between text-[10px] ${
                  mode === 'swap'
                    ? 'text-pink-300/80'
                    : liquidityMode === 'add'
                      ? 'text-green-300/80'
                      : 'text-red-300/80'
                }`}
              >
                <span>{toToken.symbol}:</span>
                <span>{swapPreview.y.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
              </div>

              {/* Show new k value in all modes */}
              <div
                className={`flex justify-between text-[10px] ${
                  mode === 'swap'
                    ? 'text-pink-300/80'
                    : liquidityMode === 'add'
                      ? 'text-green-300/80'
                      : 'text-red-300/80'
                }`}
              >
                <span>New k:</span>
                <span>{swapPreview.newK.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
              </div>

              {/* Show k change percentage (slippage for swap, liquidity change for liquidity mode) */}
              <div
                className={`flex justify-between text-[10px] ${
                  mode === 'swap'
                    ? 'text-pink-300/60'
                    : liquidityMode === 'add'
                      ? 'text-green-300/60'
                      : 'text-red-300/60'
                }`}
              >
                <span>{mode === 'swap' ? 'Slippage' : 'Δk (liquidity change)'}:</span>
                <span className={
                  mode === 'swap'
                    ? (swapPreview.slippage && swapPreview.slippage < 0 ? 'text-red-400' : 'text-green-400')
                    : (canonicalPoolData && swapPreview.newK > canonicalPoolData.k ? 'text-green-400' : 'text-red-400')
                }>
                  {mode === 'swap' && swapPreview.slippage !== undefined
                    ? `${swapPreview.slippage.toFixed(4)}%`
                    : canonicalPoolData
                      ? `${((swapPreview.newK - canonicalPoolData.k) / canonicalPoolData.k * 100).toFixed(4)}%`
                      : '0.0000%'
                  }
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Price Info */}
      <div className="mt-4 space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-cyan-300/80">Current Price</span>
          <span className="text-white font-medium">
            {canonicalPoolData ? (canonicalPoolData.reservesY / canonicalPoolData.reservesX).toFixed(2) : '0.00'} {canonicalPoolData?.tokenB || 'Token B'}/{canonicalPoolData?.tokenA || 'Token A'}
          </span>
        </div>

        {/* Current k value */}
        <div className="flex justify-between">
          <span className="text-cyan-300/80">Constant k</span>
          <span className="text-white font-medium font-mono text-xs">
            {canonicalPoolData?.k.toLocaleString(undefined, { maximumFractionDigits: 0 }) || '0'}
          </span>
        </div>

        {swapPreview && mode === 'liquidity' && canonicalPoolData && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="flex justify-between items-center"
          >
            <span className="text-cyan-300">New k:</span>
            <div className="flex items-center gap-2">
              <span className="text-white font-semibold font-mono text-xs">
                {swapPreview.newK.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </span>
              <span
                className={`text-xs ${
                  swapPreview.newK > canonicalPoolData.k ? 'text-green-400' : 'text-red-400'
                }`}
              >
                ({((swapPreview.newK - canonicalPoolData.k) / canonicalPoolData.k * 100).toFixed(2)}%)
              </span>
            </div>
          </motion.div>
        )}

        {swapPreview && mode === 'swap' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex justify-between text-pink-400"
          >
            <span>After Swap</span>
            <span className="font-medium">
              {(swapPreview.y / swapPreview.x).toFixed(2)} {toToken.symbol}/{fromToken.symbol}
              <span className="text-xs ml-1">
                ({swapPreview.priceImpact > 0 ? '+' : ''}
                {swapPreview.priceImpact.toFixed(2)}%)
              </span>
            </span>
          </motion.div>
        )}
      </div>
    </div>
  )
})
