import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, Loader2, RefreshCw, Droplets } from 'lucide-react'
import { usePools, type PoolWithAddress } from '../hooks/use-pools'
import { useMintDecimalsMap } from '../hooks/use-mint-decimals'
import { formatReservesWithDecimals } from '@/lib/utils'

interface PoolSelectorProps {
  selectedPool: PoolWithAddress | null
  onSelect: (pool: PoolWithAddress) => void
}

function truncateAddress(address: string, chars = 4): string {
  if (address.length <= chars * 2 + 3) return address
  return `${address.slice(0, chars)}...${address.slice(-chars)}`
}

export function PoolSelector({ selectedPool, onSelect }: PoolSelectorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const { data: pools, isLoading, refetch, isRefetching } = usePools()

  // Collect all unique mints from pools for batch decimals fetch
  const allMints = useMemo(() => {
    if (!pools) return []
    const mints = new Set<string>()
    pools.forEach(pool => {
      mints.add(String(pool.data.tokenAMint))
      mints.add(String(pool.data.tokenBMint))
    })
    return Array.from(mints)
  }, [pools])

  // Fetch decimals for all mints
  const { data: mintDecimals } = useMintDecimalsMap(allMints)

  // Helper to get decimals for a mint (defaults to 9)
  const getDecimals = (mint: string) => mintDecimals?.[mint] ?? 9

  const handleSelect = (pool: PoolWithAddress) => {
    onSelect(pool)
    setIsOpen(false)
  }

  return (
    <div className="relative">
      {/* Selected Pool Display / Dropdown Trigger */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 py-3 flex items-center justify-between border-2 border-[rgb(var(--neon-violet))]/30 bg-[rgb(var(--cyber-bg-card))] hover:border-[rgb(var(--neon-violet))]/60 hover:shadow-[0_0_20px_rgba(168,85,247,0.2)] transition-all"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-sm bg-[rgb(var(--neon-violet))]/20 flex items-center justify-center">
            <Droplets className="w-4 h-4 text-[rgb(var(--neon-violet))]" />
          </div>
          {selectedPool ? (
            <div className="text-left">
              <div className="font-mono-cyber text-white text-sm">
                {truncateAddress(selectedPool.data.tokenAMint)} / {truncateAddress(selectedPool.data.tokenBMint)}
              </div>
              <div className="font-mono-cyber text-[10px] text-[rgb(var(--neon-violet))]/60">
                {truncateAddress(selectedPool.address, 6)}
              </div>
            </div>
          ) : (
            <span className="font-mono-cyber text-[rgb(var(--neon-violet))]/50">
              [SELECT_POOL]
            </span>
          )}
        </div>
        <ChevronDown
          className={`w-5 h-5 text-[rgb(var(--neon-violet))] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full left-0 right-0 mt-2 z-50 border-2 border-[rgb(var(--neon-violet))]/30 bg-[rgb(var(--cyber-bg-deep))] shadow-[0_0_30px_rgba(168,85,247,0.2)] max-h-64 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-2 border-b border-[rgb(var(--neon-violet))]/20">
              <span className="font-mono-cyber text-xs text-[rgb(var(--neon-violet))]/70 tracking-widest">
                AVAILABLE_POOLS
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  refetch()
                }}
                disabled={isRefetching}
                className="p-1 hover:bg-[rgb(var(--neon-violet))]/10 rounded transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[rgb(var(--neon-violet))]/60 ${isRefetching ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Pool List */}
            <div className="overflow-y-auto max-h-48">
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 text-[rgb(var(--neon-violet))] animate-spin" />
                </div>
              ) : !pools || pools.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="font-mono-cyber text-sm text-[rgb(var(--neon-violet))]/50">
                    NO_POOLS_FOUND
                  </p>
                  <p className="font-mono-cyber text-xs text-[rgb(var(--neon-green))]/40 mt-1">
                    Create a pool first
                  </p>
                </div>
              ) : (
                pools.map((pool) => (
                  <button
                    key={pool.address}
                    onClick={() => handleSelect(pool)}
                    className={`w-full px-4 py-3 text-left border-b border-[rgb(var(--neon-violet))]/10 last:border-b-0 transition-all ${
                      selectedPool?.address === pool.address
                        ? 'bg-[rgb(var(--neon-violet))]/20'
                        : 'hover:bg-[rgb(var(--neon-violet))]/10'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-mono-cyber text-sm text-white">
                          {truncateAddress(pool.data.tokenAMint)} / {truncateAddress(pool.data.tokenBMint)}
                        </div>
                        <div className="font-mono-cyber text-[10px] text-[rgb(var(--neon-violet))]/50 mt-0.5">
                          {truncateAddress(pool.address, 8)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono-cyber text-xs text-[rgb(var(--neon-green))]/70">
                          {formatReservesWithDecimals(pool.data.tokenAReserves, getDecimals(String(pool.data.tokenAMint)))} / {formatReservesWithDecimals(pool.data.tokenBReserves, getDecimals(String(pool.data.tokenBMint)))}
                        </div>
                        <div className="font-mono-cyber text-[10px] text-[rgb(var(--neon-green))]/40">
                          RESERVES
                        </div>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
