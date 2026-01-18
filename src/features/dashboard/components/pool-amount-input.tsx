import React, { useState } from 'react'
import { AnimatedNumber } from '@/components/ui/animated-number'
import { formatNumberWithCommas } from '@/lib/utils'

interface PoolAmountInputProps {
  label: string
  mintAddress: string
  amount: string
  onAmountChange: (amount: string) => void
  balance?: number
  decimals?: number
  onMaxClick?: () => void
  disabled?: boolean
}

export const PoolAmountInput = React.memo(function PoolAmountInput({
  label,
  mintAddress,
  amount,
  onAmountChange,
  balance,
  decimals = 9,
  onMaxClick,
  disabled = false,
}: PoolAmountInputProps) {
  const [isFocused, setIsFocused] = useState(false)
  const formattedAmount = formatNumberWithCommas(amount)
  const truncatedMint = `${mintAddress.slice(0, 4)}...${mintAddress.slice(-4)}`

  const formatBalance = (bal: number) => {
    if (bal >= 1_000_000) return `${(bal / 1_000_000).toFixed(2)}M`
    if (bal >= 1_000) return `${(bal / 1_000).toFixed(2)}K`
    return bal.toLocaleString(undefined, { maximumFractionDigits: decimals })
  }

  // Dynamic font size based on value length to prevent overflow
  const getFontSize = (value: string) => {
    const len = value.replace(/,/g, '').length
    if (len > 15) return 'text-base'
    if (len > 12) return 'text-lg'
    if (len > 9) return 'text-xl'
    if (len > 6) return 'text-2xl'
    return 'text-3xl'
  }

  const fontSize = getFontSize(formattedAmount)

  return (
    <div className="relative border-2 border-[rgb(var(--neon-violet))]/40 bg-[rgb(var(--cyber-bg-card))] p-5 overflow-hidden hover:border-[rgb(var(--neon-violet))]/60 hover:shadow-[0_0_30px_rgba(168,85,247,0.2)] transition-all duration-200">
      {/* Corner brackets */}
      <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-[rgb(var(--neon-violet))]" />
      <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-[rgb(var(--neon-violet))]" />
      <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-[rgb(var(--neon-violet))]" />
      <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-[rgb(var(--neon-violet))]" />

      <div className="relative z-10 flex justify-between items-center mb-5">
        <span className="text-[rgb(var(--neon-violet))]/90 text-sm font-mono-cyber tracking-widest">
          {label.toUpperCase()}
        </span>
        {balance !== undefined && (
          <span className="text-[rgb(var(--neon-violet))]/70 text-xs font-mono-cyber">
            BAL: {formatBalance(balance)}
          </span>
        )}
      </div>

      <div className="relative z-10 flex items-center gap-3">
        {/* Token display (read-only, no click) */}
        <div className="flex items-center gap-2 px-3 py-2 border border-[rgb(var(--neon-violet))]/30 bg-[rgb(var(--cyber-bg-elevated))]/50">
          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[rgb(var(--neon-violet))] to-[rgb(var(--neon-cyan))] flex items-center justify-center text-[rgb(var(--cyber-bg-deep))] text-xs font-bold shadow-lg">
            {mintAddress.slice(0, 1).toUpperCase()}
          </div>
          <span className="font-mono-cyber text-white text-sm">[{truncatedMint}]</span>
        </div>

        {/* Amount input */}
        <div className="flex-1 min-w-0 relative overflow-hidden">
          {!isFocused && (
            <div className="text-right pointer-events-none truncate overflow-hidden">
              <AnimatedNumber
                value={formattedAmount || '0.00'}
                className={`text-white ${fontSize} font-mono-cyber font-bold`}
              />
            </div>
          )}
          <input
            type="text"
            inputMode="decimal"
            value={formattedAmount}
            onChange={(e) => onAmountChange(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder="0.00"
            disabled={disabled}
            className={`bg-transparent text-white ${fontSize} font-mono-cyber font-bold outline-none placeholder:text-[rgb(var(--neon-violet))]/20 text-right caret-[rgb(var(--neon-violet))] disabled:opacity-50 ${
              isFocused ? 'w-full' : 'absolute inset-0 opacity-0 cursor-pointer'
            }`}
          />
        </div>

        {/* MAX button */}
        {onMaxClick && (
          <button
            type="button"
            onClick={onMaxClick}
            disabled={disabled}
            className="px-2 py-1 text-xs font-mono-cyber text-[rgb(var(--neon-violet))] border border-[rgb(var(--neon-violet))]/40 hover:bg-[rgb(var(--neon-violet))]/10 hover:border-[rgb(var(--neon-violet))]/60 transition-all duration-150 disabled:opacity-50"
          >
            [MAX]
          </button>
        )}
      </div>
    </div>
  )
})
