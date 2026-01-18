import { useState, useMemo, useCallback, useEffect } from 'react'
import React from 'react'
import { motion } from 'framer-motion'
import { ArrowDownUp, Settings, Search, Plus, Loader2, Globe, ChevronDown } from 'lucide-react'
import { useThrottledCallback, useDebouncedCallback } from 'use-debounce'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { AnimatedNumber } from '@/components/ui/animated-number'
import { BondingCurveGraph } from './components/bonding-curve-graph'
import { formatNumberWithCommas, removeNumberFormatting, reservesToUiAmount, formatAmount, uiAmountToRaw, calculateSwapOutput } from '@/lib/utils'
import { usePoolMintDecimals } from './hooks/use-mint-decimals'
import { ConnectButton } from './components/connect-button'
import { useCreatePool } from './hooks/use-create-pool'
import { useTokenAccounts } from './hooks/use-token-accounts'
import { useConnector, ClusterElement } from '@solana/connector/react'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import { PoolSelector } from './components/pool-selector'
import { PoolAmountInput } from './components/pool-amount-input'
import { useDeposit } from './hooks/use-deposit'
import { useWithdraw } from './hooks/use-withdraw'
import { useSwap } from './hooks/use-swap'
import { useSync } from './hooks/use-sync'
import { useSkim } from './hooks/use-skim'
import { useLpTokenBalance } from './hooks/use-lp-token-balance'
import { usePools, type PoolWithAddress } from './hooks/use-pools'
// Mock token data
const MOCK_TOKENS = [
  { symbol: 'SOL', name: 'Solana', balance: '12.5432', mint: 'So11111111111111111111111111111111111111112', decimals: 9 },
  { symbol: 'USDC', name: 'USD Coin', balance: '1,250.00', mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', decimals: 6 },
  { symbol: 'USDT', name: 'Tether', balance: '850.50', mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', decimals: 6 },
  { symbol: 'RAY', name: 'Raydium', balance: '45.23', mint: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R', decimals: 6 },
  { symbol: 'SRM', name: 'Serum', balance: '100.00', mint: 'SRMuApVNdxXokk5GT7XD5cUUgXMBCoAz2LHeuAoKWRt', decimals: 6 },
  { symbol: 'ORCA', name: 'Orca', balance: '234.12', mint: 'orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE', decimals: 6 },
  { symbol: 'MNGO', name: 'Mango', balance: '567.89', mint: 'MangoCzJ36AjZyKwVj3VnYU4GTonjfVEnJmvvWaxLac', decimals: 6 },
]

// Token Select Modal
interface TokenSelectModalProps {
  isOpen: boolean
  onClose: () => void
  onSelect: (token: typeof MOCK_TOKENS[0]) => void
  currentToken: typeof MOCK_TOKENS[0]
}

function TokenSelectModal({ isOpen, onClose, onSelect, currentToken }: TokenSelectModalProps) {
  const [searchQuery, setSearchQuery] = useState('')

  const filteredTokens = MOCK_TOKENS.filter(
    (token) =>
      token.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
      token.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[85vh] flex flex-col gap-0 p-0 bg-[rgb(var(--cyber-bg-deep))] border-2 border-[rgb(var(--neon-green))]/40 shadow-[0_0_60px_rgba(0,255,170,0.3)] rounded-none">
        {/* Header - Fixed */}
        <DialogHeader className="p-6 pb-4">
          <DialogTitle className="font-display-cyber text-2xl text-[rgb(var(--neon-green))] tracking-wider">
            SELECT_TOKEN
          </DialogTitle>
        </DialogHeader>

        {/* Search - Fixed */}
        <div className="px-6 pb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[rgb(var(--neon-green))]" />
            <motion.input
              whileFocus={{ scale: 1.01 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
              type="search"
              placeholder="SEARCH..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-[rgb(var(--cyber-bg-card))] border border-[rgb(var(--neon-green))]/30 font-mono-cyber text-white placeholder:text-[rgb(var(--neon-green))]/30 focus:outline-none focus:border-[rgb(var(--neon-green))]/60 focus:shadow-[0_0_20px_rgba(0,255,170,0.2)] transition-spring-fast"
            />
          </div>
        </div>

        {/* Token List - Scrollable */}
        <div className="px-6 pb-6 flex-1 overflow-y-auto">
          <div className="space-y-2">
            {filteredTokens.map((token) => (
              <motion.button
                key={token.symbol}
                onClick={() => {
                  onSelect(token)
                  onClose()
                }}
                whileHover={{ scale: 1.01, x: 4, boxShadow: '0 0 15px rgba(0, 255, 170, 0.2)' }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: "spring", stiffness: 500, damping: 30 }}
                className={`w-full px-4 py-3 text-left flex items-center justify-between border ${currentToken.symbol === token.symbol
                  ? 'bg-[rgb(var(--neon-green))]/10 border-[rgb(var(--neon-green))]/50'
                  : 'bg-[rgb(var(--cyber-bg-card))] border-[rgb(var(--neon-green))]/20 hover:border-[rgb(var(--neon-green))]/40'
                  }`}
              >
                <div>
                  <div className="text-white font-mono-cyber font-semibold text-lg">[{token.symbol}]</div>
                  <div className="text-[rgb(var(--neon-green))]/70 text-sm font-mono-cyber">{token.name}</div>
                </div>
                <div className="text-[rgb(var(--neon-green))]/80 text-sm font-mono-cyber">{token.balance}</div>
              </motion.button>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// Settings Modal
interface SettingsModalProps {
  isOpen: boolean
  onClose: () => void
  swapSlippage: number
  setSwapSlippage: (value: number) => void
  liquiditySlippage: number
  setLiquiditySlippage: (value: number) => void
}

function SettingsModal({
  isOpen,
  onClose,
  swapSlippage,
  setSwapSlippage,
  liquiditySlippage,
  setLiquiditySlippage,
}: SettingsModalProps) {
  // Local state for pending changes (not applied until Save)
  const [pendingSwapSlippage, setPendingSwapSlippage] = useState(swapSlippage)
  const [pendingLiquiditySlippage, setPendingLiquiditySlippage] = useState(liquiditySlippage)
  const [customSwapSlippage, setCustomSwapSlippage] = useState('')
  const [customLiquiditySlippage, setCustomLiquiditySlippage] = useState('')

  const presetSlippages = [0.1, 0.5, 1.0]

  // Reset pending state when modal opens
  useEffect(() => {
    if (isOpen) {
      setPendingSwapSlippage(swapSlippage)
      setPendingLiquiditySlippage(liquiditySlippage)
      setCustomSwapSlippage('')
      setCustomLiquiditySlippage('')
    }
  }, [isOpen, swapSlippage, liquiditySlippage])

  const handleSave = () => {
    setSwapSlippage(pendingSwapSlippage)
    setLiquiditySlippage(pendingLiquiditySlippage)
    onClose()
  }

  const handleCancel = () => {
    onClose() // Don't save, just close
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleCancel}>
      <DialogContent className="max-w-sm max-h-[85vh] overflow-y-auto bg-[rgb(var(--cyber-bg-deep))] border-2 border-[rgb(var(--neon-green))]/40 shadow-[0_0_60px_rgba(0,255,170,0.3)] rounded-none">
        <DialogHeader>
          <DialogTitle className="font-display-cyber text-2xl text-[rgb(var(--neon-green))] tracking-wider">
            SYSTEM.CONFIG
          </DialogTitle>
        </DialogHeader>

        {/* Swap Slippage Section */}
        <div className="space-y-3">
          <div className="font-mono-cyber text-xs text-[rgb(var(--neon-cyan))]/70 tracking-widest">
            SWAP_SLIPPAGE
          </div>

          {/* Preset Slippage Buttons */}
          <div className="grid grid-cols-3 gap-2">
            {presetSlippages.map((preset) => (
              <button
                key={`swap-${preset}`}
                onClick={() => {
                  setPendingSwapSlippage(preset)
                  setCustomSwapSlippage('')
                }}
                className={`py-2 border font-mono-cyber transition-all duration-150 hover:scale-105 active:scale-95 ${pendingSwapSlippage === preset
                  ? 'border-[rgb(var(--neon-cyan))] bg-[rgb(var(--neon-cyan))]/20 text-[rgb(var(--neon-cyan))] shadow-[0_0_15px_rgba(0,255,255,0.4)]'
                  : 'border-[rgb(var(--neon-green))]/30 text-[rgb(var(--neon-green))]/70 hover:border-[rgb(var(--neon-green))]/60'
                  }`}
              >
                [{preset}%]
              </button>
            ))}
          </div>

          {/* Custom Slippage Input */}
          <div className="relative">
            <input
              type="number"
              placeholder="CUSTOM"
              value={customSwapSlippage}
              onChange={(e) => {
                setCustomSwapSlippage(e.target.value)
                const value = parseFloat(e.target.value)
                if (!isNaN(value) && value > 0) {
                  setPendingSwapSlippage(value)
                }
              }}
              className="w-full px-4 py-2 bg-transparent border border-[rgb(var(--neon-green))]/30 font-mono-cyber text-white placeholder:text-[rgb(var(--neon-green))]/30 focus:outline-none focus:border-[rgb(var(--neon-cyan))] focus:shadow-[0_0_15px_rgba(0,255,255,0.3)] transition-all"
              step="0.1"
              min="0.1"
              max="50"
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[rgb(var(--neon-green))]/50 font-mono-cyber">
              %
            </span>
          </div>
          <p className="text-[rgb(var(--neon-green))]/50 text-[10px] font-mono-cyber">
            Max price movement for swaps.
          </p>
        </div>

        {/* Divider */}
        <div className="border-t border-[rgb(var(--neon-green))]/20 my-2" />

        {/* Liquidity Slippage Section */}
        <div className="space-y-3">
          <div className="font-mono-cyber text-xs text-[rgb(var(--neon-violet))]/70 tracking-widest">
            LIQUIDITY_SLIPPAGE
          </div>

          {/* Preset Slippage Buttons */}
          <div className="grid grid-cols-3 gap-2">
            {presetSlippages.map((preset) => (
              <button
                key={`liq-${preset}`}
                onClick={() => {
                  setPendingLiquiditySlippage(preset)
                  setCustomLiquiditySlippage('')
                }}
                className={`py-2 border font-mono-cyber transition-all duration-150 hover:scale-105 active:scale-95 ${pendingLiquiditySlippage === preset
                  ? 'border-[rgb(var(--neon-violet))] bg-[rgb(var(--neon-violet))]/20 text-[rgb(var(--neon-violet))] shadow-[0_0_15px_rgba(168,85,247,0.4)]'
                  : 'border-[rgb(var(--neon-green))]/30 text-[rgb(var(--neon-green))]/70 hover:border-[rgb(var(--neon-green))]/60'
                  }`}
              >
                [{preset}%]
              </button>
            ))}
          </div>

          {/* Custom Slippage Input */}
          <div className="relative">
            <input
              type="number"
              placeholder="CUSTOM"
              value={customLiquiditySlippage}
              onChange={(e) => {
                setCustomLiquiditySlippage(e.target.value)
                const value = parseFloat(e.target.value)
                if (!isNaN(value) && value > 0) {
                  setPendingLiquiditySlippage(value)
                }
              }}
              className="w-full px-4 py-2 bg-transparent border border-[rgb(var(--neon-green))]/30 font-mono-cyber text-white placeholder:text-[rgb(var(--neon-green))]/30 focus:outline-none focus:border-[rgb(var(--neon-violet))] focus:shadow-[0_0_15px_rgba(168,85,247,0.3)] transition-all"
              step="0.1"
              min="0.1"
              max="50"
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[rgb(var(--neon-green))]/50 font-mono-cyber">
              %
            </span>
          </div>
          <p className="text-[rgb(var(--neon-green))]/50 text-[10px] font-mono-cyber">
            Min amounts for deposits/withdraws.
          </p>
        </div>

        {/* Save/Cancel Buttons */}
        <div className="flex gap-3 mt-4">
          <button
            onClick={handleCancel}
            className="flex-1 py-2 border border-[rgb(var(--neon-green))]/30 text-[rgb(var(--neon-green))]/70 font-mono-cyber hover:border-[rgb(var(--neon-green))]/60 hover:bg-[rgb(var(--neon-green))]/5 transition-all duration-150"
          >
            [CANCEL]
          </button>
          <button
            onClick={handleSave}
            className="flex-1 py-2 border border-[rgb(var(--neon-pink))] bg-[rgb(var(--neon-pink))]/20 text-[rgb(var(--neon-pink))] font-mono-cyber hover:bg-[rgb(var(--neon-pink))]/30 transition-all duration-150"
          >
            [SAVE]
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// Token type for UI display (combines mock data with real accounts)
interface DisplayToken {
  symbol: string
  name: string
  balance: string
  mint: string
  decimals: number
}

// Create Pool Modal
interface CreatePoolModalProps {
  isOpen: boolean
  onClose: () => void
  tokens: DisplayToken[]
  onSubmit: (tokenA: DisplayToken, tokenB: DisplayToken) => void
  isLoading?: boolean
  existingPools?: PoolWithAddress[]
}

// Helper to check if a pool already exists for a token pair
function poolExistsForPair(tokenAMint: string, tokenBMint: string, pools: PoolWithAddress[]): boolean {
  return pools.some(pool =>
    (pool.data.tokenAMint === tokenAMint && pool.data.tokenBMint === tokenBMint) ||
    (pool.data.tokenAMint === tokenBMint && pool.data.tokenBMint === tokenAMint)
  )
}

function CreatePoolModal({ isOpen, onClose, tokens, onSubmit, isLoading, existingPools }: CreatePoolModalProps) {
  const [tokenA, setTokenA] = useState<DisplayToken>(tokens[0] || MOCK_TOKENS[0])
  const [tokenB, setTokenB] = useState<DisplayToken>(tokens[1] || MOCK_TOKENS[1])

  // Check if pool already exists for selected token pair
  const isPoolAlreadyExists = existingPools && poolExistsForPair(tokenA.mint, tokenB.mint, existingPools)

  // Update selected tokens when tokens list changes
  useEffect(() => {
    if (tokens.length > 0) {
      setTokenA(tokens[0])
      if (tokens.length > 1) {
        setTokenB(tokens[1])
      }
    }
  }, [tokens])
  const [isSelectingA, setIsSelectingA] = useState(false)
  const [isSelectingB, setIsSelectingB] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const filteredTokens = tokens.filter(
    (token) =>
      token.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
      token.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleSubmit = () => {
    if (tokenA.mint === tokenB.mint) return
    onSubmit(tokenA, tokenB)
  }

  // Reset search when closing selection
  useEffect(() => {
    if (!isSelectingA && !isSelectingB) {
      setSearchQuery('')
    }
  }, [isSelectingA, isSelectingB])

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[85vh] flex flex-col gap-0 p-0 bg-[rgb(var(--cyber-bg-deep))] border-2 border-[rgb(var(--neon-cyan))]/40 shadow-[0_0_60px_rgba(0,230,255,0.2)] rounded-none">
        {/* Corner brackets */}
        <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[rgb(var(--neon-cyan))]" />
        <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[rgb(var(--neon-cyan))]" />
        <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[rgb(var(--neon-cyan))]" />
        <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[rgb(var(--neon-cyan))]" />

        <DialogHeader className="p-6 pb-4">
          <DialogTitle className="font-display-cyber text-2xl text-[rgb(var(--neon-cyan))] tracking-wider flex items-center gap-2">
            <Plus className="w-6 h-6" />
            CREATE_POOL
          </DialogTitle>
          <p className="font-mono-cyber text-xs text-[rgb(var(--neon-cyan))]/50 mt-1">
            Initialize a new liquidity pool
          </p>
        </DialogHeader>

        <div className="px-6 pb-6 space-y-4">
          {/* Token A Selection */}
          {isSelectingA ? (
            <div className="space-y-3">
              <div className="font-mono-cyber text-xs text-[rgb(var(--neon-cyan))]/70 tracking-widest">SELECT_TOKEN_A</div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[rgb(var(--neon-cyan))]/50" />
                <input
                  type="text"
                  placeholder="SEARCH..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-transparent border border-[rgb(var(--neon-cyan))]/30 font-mono-cyber text-white placeholder:text-[rgb(var(--neon-cyan))]/30 focus:outline-none focus:border-[rgb(var(--neon-cyan))] transition-all"
                />
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1">
                {filteredTokens.map((token) => (
                  <button
                    key={token.mint}
                    onClick={() => {
                      setTokenA(token)
                      setIsSelectingA(false)
                    }}
                    className={`w-full px-4 py-2 text-left flex items-center justify-between border transition-all ${
                      tokenA.mint === token.mint
                        ? 'bg-[rgb(var(--neon-cyan))]/10 border-[rgb(var(--neon-cyan))]/50'
                        : 'bg-transparent border-[rgb(var(--neon-cyan))]/20 hover:border-[rgb(var(--neon-cyan))]/40'
                    }`}
                  >
                    <span className="font-mono-cyber text-white">[{token.symbol}]</span>
                    <span className="font-mono-cyber text-xs text-[rgb(var(--neon-cyan))]/60">{token.name}</span>
                  </button>
                ))}
              </div>
              <button
                onClick={() => setIsSelectingA(false)}
                className="w-full py-2 border border-[rgb(var(--neon-cyan))]/30 text-[rgb(var(--neon-cyan))]/70 font-mono-cyber text-sm hover:bg-[rgb(var(--neon-cyan))]/10 transition-all"
              >
                [CANCEL]
              </button>
            </div>
          ) : isSelectingB ? (
            <div className="space-y-3">
              <div className="font-mono-cyber text-xs text-[rgb(var(--neon-cyan))]/70 tracking-widest">SELECT_TOKEN_B</div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[rgb(var(--neon-cyan))]/50" />
                <input
                  type="text"
                  placeholder="SEARCH..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-transparent border border-[rgb(var(--neon-cyan))]/30 font-mono-cyber text-white placeholder:text-[rgb(var(--neon-cyan))]/30 focus:outline-none focus:border-[rgb(var(--neon-cyan))] transition-all"
                />
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1">
                {filteredTokens.filter(t => t.mint !== tokenA.mint).map((token) => (
                  <button
                    key={token.mint}
                    onClick={() => {
                      setTokenB(token)
                      setIsSelectingB(false)
                    }}
                    className={`w-full px-4 py-2 text-left flex items-center justify-between border transition-all ${
                      tokenB.mint === token.mint
                        ? 'bg-[rgb(var(--neon-cyan))]/10 border-[rgb(var(--neon-cyan))]/50'
                        : 'bg-transparent border-[rgb(var(--neon-cyan))]/20 hover:border-[rgb(var(--neon-cyan))]/40'
                    }`}
                  >
                    <span className="font-mono-cyber text-white">[{token.symbol}]</span>
                    <span className="font-mono-cyber text-xs text-[rgb(var(--neon-cyan))]/60">{token.name}</span>
                  </button>
                ))}
              </div>
              <button
                onClick={() => setIsSelectingB(false)}
                className="w-full py-2 border border-[rgb(var(--neon-cyan))]/30 text-[rgb(var(--neon-cyan))]/70 font-mono-cyber text-sm hover:bg-[rgb(var(--neon-cyan))]/10 transition-all"
              >
                [CANCEL]
              </button>
            </div>
          ) : (
            <>
              {/* Token A Display */}
              <div>
                <div className="font-mono-cyber text-xs text-[rgb(var(--neon-cyan))]/70 tracking-widest mb-2">TOKEN_A</div>
                <button
                  onClick={() => setIsSelectingA(true)}
                  className="w-full px-4 py-3 flex items-center justify-between border-2 border-[rgb(var(--neon-cyan))]/30 bg-[rgb(var(--cyber-bg-card))] hover:border-[rgb(var(--neon-cyan))]/60 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-sm bg-[rgb(var(--neon-cyan))]/20 flex items-center justify-center font-mono-cyber text-[rgb(var(--neon-cyan))] text-xs">
                      {tokenA.symbol.slice(0, 2)}
                    </div>
                    <span className="font-mono-cyber text-white">[{tokenA.symbol}]</span>
                  </div>
                  <span className="font-mono-cyber text-xs text-[rgb(var(--neon-cyan))]/50">{tokenA.name}</span>
                </button>
              </div>

              {/* Token B Display */}
              <div>
                <div className="font-mono-cyber text-xs text-[rgb(var(--neon-cyan))]/70 tracking-widest mb-2">TOKEN_B</div>
                <button
                  onClick={() => setIsSelectingB(true)}
                  className="w-full px-4 py-3 flex items-center justify-between border-2 border-[rgb(var(--neon-cyan))]/30 bg-[rgb(var(--cyber-bg-card))] hover:border-[rgb(var(--neon-cyan))]/60 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-sm bg-[rgb(var(--neon-cyan))]/20 flex items-center justify-center font-mono-cyber text-[rgb(var(--neon-cyan))] text-xs">
                      {tokenB.symbol.slice(0, 2)}
                    </div>
                    <span className="font-mono-cyber text-white">[{tokenB.symbol}]</span>
                  </div>
                  <span className="font-mono-cyber text-xs text-[rgb(var(--neon-cyan))]/50">{tokenB.name}</span>
                </button>
              </div>

              {/* Pool Preview */}
              <div className="p-4 border border-[rgb(var(--neon-cyan))]/20 bg-[rgb(var(--cyber-bg-elevated))]">
                <div className="font-mono-cyber text-xs text-[rgb(var(--neon-cyan))]/70 tracking-widest mb-2">POOL_PREVIEW</div>
                <div className="font-mono-cyber text-lg text-white">
                  {tokenA.symbol} / {tokenB.symbol}
                </div>
                <div className="font-mono-cyber text-[10px] text-[rgb(var(--neon-cyan))]/50 mt-1 break-all">
                  {tokenA.mint.slice(0, 8)}...{tokenA.mint.slice(-4)} &lt;-&gt; {tokenB.mint.slice(0, 8)}...{tokenB.mint.slice(-4)}
                </div>
              </div>

              {/* Warning if same tokens */}
              {tokenA.mint === tokenB.mint && (
                <div className="p-3 border border-[rgb(var(--neon-orange))]/50 bg-[rgb(var(--neon-orange))]/10">
                  <p className="font-mono-cyber text-xs text-[rgb(var(--neon-orange))]">
                    ⚠ TOKEN_A and TOKEN_B must be different
                  </p>
                </div>
              )}

              {/* Warning if pool already exists */}
              {isPoolAlreadyExists && tokenA.mint !== tokenB.mint && (
                <div className="p-3 border border-[rgb(var(--neon-orange))]/50 bg-[rgb(var(--neon-orange))]/10">
                  <p className="font-mono-cyber text-xs text-[rgb(var(--neon-orange))]">
                    ⚠ Pool for {tokenA.symbol}/{tokenB.symbol} already exists
                  </p>
                </div>
              )}

              {/* Submit Button */}
              <button
                onClick={handleSubmit}
                disabled={tokenA.mint === tokenB.mint || isLoading || isPoolAlreadyExists}
                className="w-full py-3 border-2 border-[rgb(var(--neon-cyan))] bg-[rgb(var(--neon-cyan))]/20 text-[rgb(var(--neon-cyan))] font-mono-cyber tracking-widest hover:bg-[rgb(var(--neon-cyan))]/30 hover:shadow-[0_0_25px_rgba(0,230,255,0.4)] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    [INITIALIZING...]
                  </>
                ) : isPoolAlreadyExists ? (
                  '[POOL_EXISTS]'
                ) : (
                  '[INITIALIZE_POOL]'
                )}
              </button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

// Create Pool Modal with Mutation - wrapper that integrates useCreatePool hook
interface CreatePoolModalWithMutationProps {
  isOpen: boolean
  onClose: () => void
}

function CreatePoolModalWithMutation({ isOpen, onClose }: CreatePoolModalWithMutationProps) {
  const createPoolMutation = useCreatePool()
  const { accounts: tokenAccounts, isLoading: isLoadingTokens } = useTokenAccounts()
  const { data: existingPools } = usePools()

  // Convert TokenAccount[] to DisplayToken[] for the modal
  const displayTokens: DisplayToken[] = useMemo(() => {
    if (tokenAccounts.length === 0) {
      // Return mock tokens if no real tokens (for development/testing)
      return MOCK_TOKENS
    }

    return tokenAccounts.map((account): DisplayToken => ({
      symbol: account.mint.slice(0, 4).toUpperCase(), // Use first 4 chars of mint as symbol placeholder
      name: `Token ${account.mint.slice(0, 8)}...`,
      balance: account.uiBalance.toLocaleString(undefined, { maximumFractionDigits: account.decimals }),
      mint: account.mint,
      decimals: account.decimals,
    }))
  }, [tokenAccounts])

  const handleSubmit = useCallback((tokenA: DisplayToken, tokenB: DisplayToken) => {
    createPoolMutation.mutate(
      { tokenAMint: tokenA.mint, tokenBMint: tokenB.mint },
      {
        onSuccess: () => {
          onClose()
        }
      }
    )
  }, [createPoolMutation, onClose])

  // Show loading state or "no tokens" message
  if (isOpen && tokenAccounts.length === 0 && !isLoadingTokens) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-md bg-[rgb(var(--cyber-bg-deep))] border-2 border-[rgb(var(--neon-cyan))]/40">
          <DialogHeader>
            <DialogTitle className="font-display-cyber text-2xl text-[rgb(var(--neon-cyan))] tracking-wider">
              CREATE_POOL
            </DialogTitle>
          </DialogHeader>
          <div className="p-6 text-center">
            <p className="font-mono-cyber text-[rgb(var(--neon-orange))] mb-4">
              No tokens found in your wallet.
            </p>
            <p className="font-mono-cyber text-sm text-[rgb(var(--neon-green))]/60">
              You need at least 2 different tokens to create a pool.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <CreatePoolModal
      isOpen={isOpen}
      onClose={onClose}
      tokens={displayTokens}
      onSubmit={handleSubmit}
      isLoading={createPoolMutation.isPending || isLoadingTokens}
      existingPools={existingPools}
    />
  )
}

// Percentage Slider Component
interface PercentageSliderProps {
  percentage: number
  onChange: (percentage: number) => void
  color: 'pink' | 'green' | 'red' | 'violet' | 'orange'
  label: string
}

const PercentageSlider = React.memo(function PercentageSlider({ percentage, onChange, color, label }: PercentageSliderProps) {
  // Color classes for each mode
  const colorClasses = {
    pink: {
      text: 'text-[rgb(var(--neon-pink))]',
      textFaded: 'text-[rgb(var(--neon-pink))]/70',
      textLight: 'text-[rgb(var(--neon-pink))]/50',
      bg: 'bg-[rgb(var(--neon-pink))]',
      bgFaded: 'bg-[rgb(var(--neon-pink))]/10',
      border: 'border-[rgb(var(--neon-pink))]/30',
      borderFocus: 'focus:border-[rgb(var(--neon-pink))]',
      hoverBg: 'hover:bg-[rgb(var(--neon-pink))]/10',
      shadow: 'shadow-[0_0_8px_rgba(255,0,110,0.6)]',
    },
    green: {
      text: 'text-[rgb(var(--neon-green))]',
      textFaded: 'text-[rgb(var(--neon-green))]/70',
      textLight: 'text-[rgb(var(--neon-green))]/50',
      bg: 'bg-[rgb(var(--neon-green))]',
      bgFaded: 'bg-[rgb(var(--neon-green))]/10',
      border: 'border-[rgb(var(--neon-green))]/30',
      borderFocus: 'focus:border-[rgb(var(--neon-green))]',
      hoverBg: 'hover:bg-[rgb(var(--neon-green))]/10',
      shadow: 'shadow-[0_0_8px_rgba(0,255,170,0.6)]',
    },
    red: {
      text: 'text-[rgb(var(--neon-red))]',
      textFaded: 'text-[rgb(var(--neon-red))]/70',
      textLight: 'text-[rgb(var(--neon-red))]/50',
      bg: 'bg-[rgb(var(--neon-red))]',
      bgFaded: 'bg-[rgb(var(--neon-red))]/10',
      border: 'border-[rgb(var(--neon-red))]/30',
      borderFocus: 'focus:border-[rgb(var(--neon-red))]',
      hoverBg: 'hover:bg-[rgb(var(--neon-red))]/10',
      shadow: 'shadow-[0_0_8px_rgba(255,20,60,0.6)]',
    },
    violet: {
      text: 'text-[rgb(var(--neon-violet))]',
      textFaded: 'text-[rgb(var(--neon-violet))]/70',
      textLight: 'text-[rgb(var(--neon-violet))]/50',
      bg: 'bg-[rgb(var(--neon-violet))]',
      bgFaded: 'bg-[rgb(var(--neon-violet))]/10',
      border: 'border-[rgb(var(--neon-violet))]/30',
      borderFocus: 'focus:border-[rgb(var(--neon-violet))]',
      hoverBg: 'hover:bg-[rgb(var(--neon-violet))]/10',
      shadow: 'shadow-[0_0_8px_rgba(168,85,247,0.6)]',
    },
    orange: {
      text: 'text-[rgb(var(--neon-orange))]',
      textFaded: 'text-[rgb(var(--neon-orange))]/70',
      textLight: 'text-[rgb(var(--neon-orange))]/50',
      bg: 'bg-[rgb(var(--neon-orange))]',
      bgFaded: 'bg-[rgb(var(--neon-orange))]/10',
      border: 'border-[rgb(var(--neon-orange))]/30',
      borderFocus: 'focus:border-[rgb(var(--neon-orange))]',
      hoverBg: 'hover:bg-[rgb(var(--neon-orange))]/10',
      shadow: 'shadow-[0_0_8px_rgba(249,115,22,0.6)]',
    },
  }

  const colors = colorClasses[color]

  // Memoize quick percentage buttons to prevent re-creation on every render
  const QUICK_PERCENTAGES = useMemo(() => [25, 50, 75, 100], [])

  return (
    <div className="relative z-10 space-y-3">
      {/* Header with percentage display */}
      <div className="flex justify-between font-mono-cyber text-sm">
        <span className={`${colors.textFaded} tracking-wider`}>{label}:</span>
        <span className={`${colors.text} font-bold`}>{percentage}%</span>
      </div>

      {/* Visual block representation */}
      <div className="relative">
        <div className={`h-6 ${colors.bgFaded} overflow-hidden`}>
          <div
            className={`h-full w-full ${colors.bg}`}
            style={{
              transform: `scaleX(${percentage / 100})`,
              transformOrigin: 'left',
              willChange: 'transform',
              boxShadow: '0 0 4px currentColor',
              // Apple-style smooth transition
              transition: 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)'
            }}
          />
        </div>

        {/* Invisible range input */}
        <input
          type="range"
          min="0"
          max="100"
          step="1"
          value={percentage}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 w-full opacity-0 cursor-pointer"
        />
      </div>

      {/* Percentage input field */}
      <div className="relative">
        <input
          type="number"
          min="0"
          max="100"
          step="1"
          value={percentage}
          onChange={(e) => {
            const val = Math.max(0, Math.min(100, Number(e.target.value)))
            onChange(val)
          }}
          className={`w-full px-4 py-2 bg-transparent border ${colors.border} font-mono-cyber text-white ${colors.borderFocus} focus:outline-none transition-all`}
        />
        <span className={`absolute right-4 top-1/2 -translate-y-1/2 ${colors.textLight} font-mono-cyber`}>
          %
        </span>
      </div>

      {/* Quick percentage buttons */}
      <div className="flex gap-2">
        {QUICK_PERCENTAGES.map((pct) => (
          <button
            key={pct}
            onClick={() => onChange(pct)}
            className={`flex-1 px-3 py-2 border ${colors.border} font-mono-cyber text-sm ${colors.text} ${colors.hoverBg} transition-transform duration-100 hover:scale-105 active:scale-95`}
          >
            [{pct}%]
          </button>
        ))}
      </div>
    </div>
  )
})

// Token Input Component
interface TokenInputProps {
  label: string
  selectedToken: typeof MOCK_TOKENS[0]
  amount: string
  onAmountChange: (amount: string) => void
  onTokenClick: () => void
}

const TokenInput = React.memo(function TokenInput({ label, selectedToken, amount, onAmountChange, onTokenClick }: TokenInputProps) {
  const [isFocused, setIsFocused] = useState(false)
  const formattedAmount = formatNumberWithCommas(amount)

  return (
    <div className="relative border-2 border-[rgb(var(--neon-green))]/40 bg-[rgb(var(--cyber-bg-card))] p-5 overflow-hidden hover:border-[rgb(var(--neon-green))]/60 hover:shadow-[0_0_30px_rgba(0,255,170,0.2)] transition-all duration-200">
      {/* Corner brackets */}
      <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-[rgb(var(--neon-green))]"></div>
      <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-[rgb(var(--neon-green))]"></div>
      <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-[rgb(var(--neon-green))]"></div>
      <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-[rgb(var(--neon-green))]"></div>

      <div className="relative z-10 flex justify-between items-center mb-3">
        <span className="text-[rgb(var(--neon-green))]/90 text-sm font-mono-cyber tracking-widest">{label.toUpperCase()}</span>
        <span className="text-[rgb(var(--neon-green))]/70 text-xs font-mono-cyber">BAL: {selectedToken.balance}</span>
      </div>

      <div className="relative z-10 flex items-center gap-3">
        <button
          onClick={onTokenClick}
          className="flex items-center gap-2 px-3 py-2 border border-[rgb(var(--neon-green))]/30 hover:border-[rgb(var(--neon-green))]/60 hover:shadow-[0_0_15px_rgba(0,255,170,0.3)] transition-all duration-150 bg-[rgb(var(--cyber-bg-elevated))]/50 active:scale-95"
        >
          {/* Token Icon - static, no animation */}
          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[rgb(var(--neon-green))] to-[rgb(var(--neon-cyan))] flex items-center justify-center text-[rgb(var(--cyber-bg-deep))] text-xs font-bold shadow-lg">
            {selectedToken.symbol[0]}
          </div>

          <span className="font-mono-cyber text-white font-semibold">[{selectedToken.symbol}]</span>
          <svg
            className="w-4 h-4 text-[rgb(var(--neon-green))]"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {/* Amount display with focus-based switching */}
        <div className="flex-1 min-w-0 relative">
          {/* AnimatedNumber shown when not focused */}
          {!isFocused && (
            <div className="text-right pointer-events-none">
              <AnimatedNumber
                value={formattedAmount || '0.00'}
                className="text-white text-3xl font-mono-cyber font-bold"
              />
            </div>
          )}

          {/* Input - always present but transparent when not focused */}
          <input
            type="text"
            inputMode="decimal"
            value={formattedAmount}
            onChange={(e) => onAmountChange(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder="0.00"
            className={`bg-transparent text-white text-3xl font-mono-cyber font-bold outline-none placeholder:text-[rgb(var(--neon-green))]/20 text-right caret-[rgb(var(--neon-green))] ${isFocused ? 'w-full' : 'absolute inset-0 opacity-0 cursor-pointer'
              }`}
          />
        </div>
      </div>
    </div>
  )
})

// Main Dashboard Component
function DashboardFeature() {
  // Mode state
  const [mode, setMode] = useState<'swap' | 'liquidity' | 'other'>('swap')
  const [liquidityMode, setLiquidityMode] = useState<'add' | 'remove'>('add')
  const [removePercentage, setRemovePercentage] = useState(0)
  const [swapPercentage, setSwapPercentage] = useState(0)
  const [addPercentage, setAddPercentage] = useState(0)
  const [swapDirection, setSwapDirection] = useState(true) // true = A→B, false = B→A

  const [fromToken, setFromToken] = useState(MOCK_TOKENS[0])
  const [toToken, setToToken] = useState(MOCK_TOKENS[1])
  const [fromAmount, setFromAmount] = useState('')
  const [toAmount, setToAmount] = useState('')
  const [isRotated, setIsRotated] = useState(false)
  const [swapSlippage, setSwapSlippage] = useState(0.5)
  const [liquiditySlippage, setLiquiditySlippage] = useState(0.5)

  // Modal states
  const [isFromTokenModalOpen, setIsFromTokenModalOpen] = useState(false)
  const [isToTokenModalOpen, setIsToTokenModalOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isCreatePoolOpen, setIsCreatePoolOpen] = useState(false)

  // Pool selection state for liquidity
  const [selectedPool, setSelectedPool] = useState<PoolWithAddress | null>(null)

  // Get pools data to sync selectedPool with fresh data after mutations
  const { data: pools } = usePools()

  // Sync selectedPool with fresh pools data after refetch (e.g., after deposit)
  useEffect(() => {
    if (selectedPool && pools) {
      const freshPool = pools.find(p => p.address === selectedPool.address)
      if (freshPool && (
        freshPool.data.tokenAReserves !== selectedPool.data.tokenAReserves ||
        freshPool.data.tokenBReserves !== selectedPool.data.tokenBReserves
      )) {
        setSelectedPool(freshPool)
      }
    }
  }, [pools, selectedPool])

  // Fetch decimals for selected pool's tokens
  const { data: poolDecimals } = usePoolMintDecimals(
    selectedPool ? String(selectedPool.data.tokenAMint) : null,
    selectedPool ? String(selectedPool.data.tokenBMint) : null
  )
  const tokenADecimals = poolDecimals?.tokenADecimals ?? 9
  const tokenBDecimals = poolDecimals?.tokenBDecimals ?? 9

  // Get connected wallet account for mutations
  const { account } = useConnector()

  // Deposit mutation hook
  const depositMutation = useDeposit()

  // Withdraw mutation hook
  const withdrawMutation = useWithdraw()

  // Swap mutation hook
  const swapMutation = useSwap()
  const syncMutation = useSync()
  const skimMutation = useSkim()

  // Get LP token balance for selected pool
  const lpTokenBalance = useLpTokenBalance(
    selectedPool ? String(selectedPool.data.tokenAMint) : null,
    selectedPool ? String(selectedPool.data.tokenBMint) : null
  )

  // Get real wallet token balances
  const { accounts: tokenAccounts } = useTokenAccounts()

  // Get balance for selected pool's tokens
  // Note: String() conversion needed because Address type from Codama is a branded string
  const tokenABalance = useMemo(() => {
    if (!selectedPool) return { uiBalance: 0, decimals: 9, balance: 0n }
    const mintAddress = String(selectedPool.data.tokenAMint)
    const account = tokenAccounts.find(a => a.mint === mintAddress)
    return account ?? { uiBalance: 0, decimals: 9, balance: 0n }
  }, [selectedPool, tokenAccounts])

  const tokenBBalance = useMemo(() => {
    if (!selectedPool) return { uiBalance: 0, decimals: 9, balance: 0n }
    const mintAddress = String(selectedPool.data.tokenBMint)
    const account = tokenAccounts.find(a => a.mint === mintAddress)
    return account ?? { uiBalance: 0, decimals: 9, balance: 0n }
  }, [selectedPool, tokenAccounts])

  // Detect if this is a zero-liquidity pool (first deposit sets the price)
  // Check actual reserves instead of kLast - if both are 0, pool has no liquidity
  const isZeroLiquidityPool = useMemo(() => {
    if (!selectedPool) return false
    const reserveA = Number(selectedPool.data.tokenAReserves)
    const reserveB = Number(selectedPool.data.tokenBReserves)
    return reserveA === 0 && reserveB === 0
  }, [selectedPool])

  // Use real pool reserves when pool is selected, otherwise default to 0
  // Convert raw reserves to UI amounts using token decimals
  const poolReserveX = useMemo(() => {
    if (selectedPool) {
      return reservesToUiAmount(selectedPool.data.tokenAReserves, tokenADecimals)
    }
    return 0
  }, [selectedPool, tokenADecimals])

  const poolReserveY = useMemo(() => {
    if (selectedPool) {
      return reservesToUiAmount(selectedPool.data.tokenBReserves, tokenBDecimals)
    }
    return 0
  }, [selectedPool, tokenBDecimals])

  // Placeholder for Sync/Skim functionality
  // In production, these would be actual token account balances from the pool's ATAs
  const tokenBalanceX = poolReserveX // No excess for now
  const tokenBalanceY = poolReserveY // No excess for now
  const deltaX = tokenBalanceX - poolReserveX // 0
  const deltaY = tokenBalanceY - poolReserveY // 0

  // Exchange rate: how many Token B per Token A
  const exchangeRate = poolReserveX > 0 ? poolReserveY / poolReserveX : 0

  // Helper to truncate mint address for display
  const truncateMint = (mint: string) => `${mint.slice(0, 4)}...${mint.slice(-4)}`

  // Display symbols - use actual pool mints when selected, otherwise mock token symbols
  const tokenASymbol = selectedPool
    ? truncateMint(String(selectedPool.data.tokenAMint))
    : fromToken.symbol

  const tokenBSymbol = selectedPool
    ? truncateMint(String(selectedPool.data.tokenBMint))
    : toToken.symbol

  // Debounced AMM calculation for input changes
  const debouncedAMMCalc = useDebouncedCallback(
    (amount: string, currentMode: 'swap' | 'liquidity') => {
      const numAmount = parseFloat(amount)

      if (!isNaN(numAmount)) {
        if (currentMode === 'swap') {
          // Swap mode: use constant product formula with 0.3% fee (Uniswap V2 style)
          // Skip if no reserves
          if (poolReserveX > 0 && poolReserveY > 0) {
            const inputWithFee = numAmount * 0.997
            const newX = poolReserveX + inputWithFee
            const newY = (poolReserveX * poolReserveY) / newX
            const output = poolReserveY - newY
            setToAmount(formatAmount(output))
          }
        } else {
          // Liquidity mode: proportional calculation (Δy = (y/x) * Δx)
          // Skip for zero-liquidity pools - user sets amounts independently
          if (!isZeroLiquidityPool && poolReserveX > 0) {
            const proportionalAmount = (poolReserveY / poolReserveX) * numAmount
            setToAmount(formatAmount(proportionalAmount))
          }
        }
      } else {
        setToAmount('')
      }
    },
    150 // 150ms debounce
  )

  // Calculate output amount for Swap mode or proportional amount for Liquidity mode
  const handleFromAmountChange = useCallback((amount: string) => {
    // Remove commas for parsing
    const cleanAmount = removeNumberFormatting(amount)

    // Validate input (allow numbers, single decimal point, and empty string)
    if (cleanAmount !== '' && !/^\d*\.?\d*$/.test(cleanAmount)) {
      return // Invalid input, ignore
    }

    // Store clean value (immediate UI update)
    setFromAmount(cleanAmount)

    // Update slider percentage based on typed amount (for liquidity mode)
    if (mode === 'liquidity' && tokenABalance.uiBalance > 0 && cleanAmount) {
      const typedValue = parseFloat(cleanAmount) || 0
      const percentage = (typedValue / tokenABalance.uiBalance) * 100
      setAddPercentage(Math.min(Math.max(percentage, 0), 100))
    } else if (mode === 'liquidity' && !cleanAmount) {
      setAddPercentage(0)
    }

    // Debounced calculation (only for swap/liquidity modes)
    if (mode === 'swap' || mode === 'liquidity') {
      debouncedAMMCalc(cleanAmount, mode)
    }
  }, [mode, debouncedAMMCalc, tokenABalance.uiBalance])

  // Handle Token B amount change in Liquidity mode (reverse calculation)
  const handleToAmountChange = useCallback((amount: string) => {
    // Remove commas for parsing
    const cleanAmount = removeNumberFormatting(amount)

    // Validate input
    if (cleanAmount !== '' && !/^\d*\.?\d*$/.test(cleanAmount)) {
      return
    }

    setToAmount(cleanAmount)

    // Skip proportional calc for zero-liquidity pools - user sets amounts independently
    if (mode === 'liquidity' && liquidityMode === 'add' && !isZeroLiquidityPool && poolReserveY > 0) {
      const numAmount = parseFloat(cleanAmount)
      if (!isNaN(numAmount)) {
        // Reverse proportional calculation (Δx = (x/y) * Δy)
        const proportionalAmount = (poolReserveX / poolReserveY) * numAmount
        setFromAmount(formatAmount(proportionalAmount))
      }
    }
  }, [mode, liquidityMode, poolReserveX, poolReserveY, isZeroLiquidityPool])

  // Throttled Remove calculation - uses real LP balance and total supply
  const throttledRemoveCalc = useThrottledCallback(
    (percentage: number) => {
      // Use real LP token balance and total supply
      const userLPTokens = lpTokenBalance.uiBalance
      const totalSupply = lpTokenBalance.totalSupplyUi

      if (totalSupply === 0 || userLPTokens === 0) {
        setFromAmount('0')
        setToAmount('0')
        return
      }

      const lpTokensToRemove = userLPTokens * (percentage / 100)
      const shareOfPool = lpTokensToRemove / totalSupply

      const tokenAAmount = poolReserveX * shareOfPool
      const tokenBAmount = poolReserveY * shareOfPool

      setFromAmount(formatAmount(tokenAAmount, tokenADecimals))
      setToAmount(formatAmount(tokenBAmount, tokenBDecimals))
    },
    16, // 60fps (16ms)
    { leading: true, trailing: true }
  )

  // Handle Remove Liquidity percentage change
  const handleRemovePercentageChange = useCallback((percentage: number) => {
    setRemovePercentage(percentage) // Instant UI update
    throttledRemoveCalc(percentage)  // Throttled calculation
  }, [throttledRemoveCalc])

  // Throttled Swap calculation - uses pool reserves and swap direction
  const throttledSwapCalc = useThrottledCallback(
    (inputAmount: string) => {
      if (!selectedPool || !inputAmount) {
        setToAmount('0')
        return
      }

      const amountIn = parseFloat(removeNumberFormatting(inputAmount)) || 0
      if (amountIn <= 0) {
        setToAmount('0')
        return
      }

      // Get reserves based on swap direction
      const reserveIn = swapDirection ? poolReserveX : poolReserveY
      const reserveOut = swapDirection ? poolReserveY : poolReserveX

      const amountOut = calculateSwapOutput(amountIn, reserveIn, reserveOut)
      const outputDecimals = swapDirection ? tokenBDecimals : tokenADecimals

      setToAmount(formatAmount(amountOut, outputDecimals))
    },
    16, // 60fps (16ms)
    { leading: true, trailing: true }
  )

  // Handle Swap input amount change
  const handleSwapAmountChange = useCallback((value: string) => {
    const cleaned = removeNumberFormatting(value)
    if (/^\d*\.?\d*$/.test(cleaned)) {
      setFromAmount(cleaned)
      throttledSwapCalc(cleaned)
    }
  }, [throttledSwapCalc])

  // Handle Swap mode percentage change (for slider)
  const handleSwapPercentageChange = useCallback((percentage: number) => {
    setSwapPercentage(percentage)
    // Calculate amount from percentage of balance
    const balance = swapDirection ? tokenABalance.uiBalance : tokenBBalance.uiBalance
    const decimals = swapDirection ? tokenADecimals : tokenBDecimals
    const amount = formatAmount(balance * (percentage / 100), decimals)
    setFromAmount(amount)
    throttledSwapCalc(amount)
  }, [throttledSwapCalc, swapDirection, tokenABalance.uiBalance, tokenBBalance.uiBalance, tokenADecimals, tokenBDecimals])

  // Throttled Add calculation - uses real wallet balances
  const throttledAddCalc = useThrottledCallback(
    (percentage: number) => {
      // Use real wallet balance for Token A
      const balanceA = tokenABalance.uiBalance
      const amountA = balanceA * (percentage / 100)

      setFromAmount(formatAmount(amountA))

      // For zero-liquidity pools, don't auto-calculate Token B
      // User sets both amounts independently to define initial price ratio
      if (isZeroLiquidityPool) {
        return
      }

      // For existing liquidity, calculate proportional amount based on pool reserves (UI amounts)
      if (poolReserveX > 0) {
        const proportionalAmount = (poolReserveY / poolReserveX) * amountA
        setToAmount(formatAmount(proportionalAmount))
      }
    },
    16, // 60fps (16ms)
    { leading: true, trailing: true }
  )

  // Handle Add Liquidity percentage change
  const handleAddPercentageChange = useCallback((percentage: number) => {
    setAddPercentage(percentage) // Instant UI update
    throttledAddCalc(percentage)  // Throttled calculation
  }, [throttledAddCalc])

  // Handle MAX button clicks for Add Liquidity
  const handleMaxTokenA = useCallback(() => {
    setFromAmount(formatAmount(tokenABalance.uiBalance, tokenADecimals))
    setAddPercentage(100)

    // For zero-liquidity pools, don't auto-calculate Token B
    if (isZeroLiquidityPool) {
      return
    }

    // For existing liquidity, calculate proportional Token B (using UI-converted reserves)
    if (poolReserveX > 0) {
      const proportionalAmount = (poolReserveY / poolReserveX) * tokenABalance.uiBalance
      setToAmount(formatAmount(proportionalAmount, tokenBDecimals))
    }
  }, [tokenABalance.uiBalance, tokenADecimals, tokenBDecimals, isZeroLiquidityPool, poolReserveX, poolReserveY])

  const handleMaxTokenB = useCallback(() => {
    setToAmount(formatAmount(tokenBBalance.uiBalance, tokenBDecimals))

    // For zero-liquidity pools, don't auto-calculate Token A
    if (isZeroLiquidityPool) {
      return
    }

    // For existing liquidity, calculate proportional Token A (using UI-converted reserves)
    if (poolReserveY > 0 && tokenBBalance.uiBalance > 0) {
      // Calculate Token A amount needed for max Token B
      const amountA = (poolReserveX / poolReserveY) * tokenBBalance.uiBalance
      setFromAmount(formatAmount(amountA, tokenADecimals))
      // Calculate what percentage of Token A balance this represents
      const percentageOfA = tokenABalance.uiBalance > 0
        ? (amountA / tokenABalance.uiBalance) * 100
        : 0
      setAddPercentage(Math.min(percentageOfA, 100))
    }
  }, [tokenBBalance.uiBalance, tokenABalance.uiBalance, tokenADecimals, tokenBDecimals, isZeroLiquidityPool, poolReserveX, poolReserveY])

  // Swap tokens - use functional updates to avoid stale closure issues
  const handleSwap = useCallback(() => {
    setIsRotated(prev => !prev)
    setFromToken(prev => {
      setToToken(prev)
      return toToken
    })
    setFromAmount(prev => {
      setToAmount(prev)
      return toAmount
    })
  }, [toToken, toAmount])

  return (
    <div className="min-h-screen bg-gradient-to-br from-[rgb(var(--cyber-bg-deep))] via-[#0a0e15] to-[#050810]">
      {/* Cluster Selector & Connect Wallet - Fixed top-right */}
      <div className="fixed top-4 right-4 z-50 flex items-center gap-3">
        <ClusterElement
          render={({ cluster, clusters, setCluster }) => (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 px-3 py-2 border border-[rgb(var(--neon-green))]/30 hover:border-[rgb(var(--neon-green))]/60 transition-all bg-[rgb(var(--cyber-bg-card))]">
                  <Globe className="w-4 h-4 text-[rgb(var(--neon-green))]" />
                  <span className="font-mono-cyber text-xs text-[rgb(var(--neon-green))]">
                    {cluster?.label?.toUpperCase() || 'NETWORK'}
                  </span>
                  <ChevronDown className="w-3 h-3 text-[rgb(var(--neon-green))]/60" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="bg-[rgb(var(--cyber-bg-deep))] border-2 border-[rgb(var(--neon-green))]/40 rounded-none"
              >
                {clusters.map(c => (
                  <DropdownMenuItem
                    key={c.id}
                    onClick={() => setCluster(c.id)}
                    className={`font-mono-cyber text-xs cursor-pointer rounded-none ${
                      cluster?.id === c.id
                        ? 'text-[rgb(var(--neon-green))] bg-[rgb(var(--neon-green))]/10'
                        : 'text-white/70 hover:text-white hover:bg-[rgb(var(--neon-green))]/5'
                    }`}
                  >
                    {cluster?.id === c.id && '> '}{c.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        />
        <ConnectButton />
      </div>

      {/* Cyberpunk Grid Background */}
      <div
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage: `
            repeating-linear-gradient(90deg, rgba(0,255,170,0.03) 0px, transparent 1px, transparent 40px),
            repeating-linear-gradient(0deg, rgba(0,255,170,0.03) 0px, transparent 1px, transparent 40px)
          `,
        }}
      ></div>

      {/* Neon Glow Orbs - Reduced blur for performance */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-20 w-96 h-96 bg-[rgb(var(--neon-green))]/5 rounded-full blur-xl animate-glow-opacity"></div>
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-[rgb(var(--neon-pink))]/5 rounded-full blur-xl animate-glow-opacity" style={{ animationDelay: '1.5s' }}></div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex items-center justify-center min-h-full overflow-y-auto p-4 py-8">
        <div className="w-full max-w-7xl">
          <div className="flex flex-col lg:flex-row items-start gap-6">
            {/* Left: Swap Card */}
            <div className="w-full lg:w-auto lg:flex-shrink-0">
              {/* Main Swap Card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                className="relative bg-[rgb(var(--cyber-bg-card))] border-2 border-[rgb(var(--neon-green))]/15 rounded-none p-6 shadow-[0_0_40px_rgba(0,255,170,0.1)] hover:shadow-[0_0_60px_rgba(0,255,170,0.2)] transition-spring w-full lg:w-[520px] lg:min-h-[650px]"
              >
                {/* Corner Brackets */}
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
                  repeating-linear-gradient(90deg, rgba(0,255,170,0.03) 0px, transparent 1px, transparent 40px),
                  repeating-linear-gradient(0deg, rgba(0,255,170,0.03) 0px, transparent 1px, transparent 40px)
                `
                  }}
                ></div>
                {/* Header with Mode Tabs */}
                <div className="relative z-10 flex justify-between items-center mb-6">
                  {/* Mode Tabs - Optimized with CSS animations instead of framer-motion */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => setMode('swap')}
                      className={`px-5 py-2.5 rounded-none font-display-cyber font-bold text-sm tracking-wider transition-transform duration-150 hover:scale-102 active:scale-98 ${mode === 'swap'
                        ? 'bg-[rgb(var(--neon-pink))]/20 text-[rgb(var(--neon-pink))] border-2 border-[rgb(var(--neon-pink))] mode-tab-active-pink'
                        : 'bg-[rgb(var(--cyber-bg-elevated))] text-[rgb(var(--neon-green))]/70 border-2 border-[rgb(var(--neon-green))]/30 hover:border-[rgb(var(--neon-green))]/60'
                        }`}
                    >
                      SWAP
                    </button>
                    <button
                      onClick={() => setMode('liquidity')}
                      className={`px-5 py-2.5 rounded-none font-display-cyber font-bold text-sm tracking-wider transition-transform duration-150 hover:scale-102 active:scale-98 ${mode === 'liquidity'
                        ? 'bg-[rgb(var(--neon-green))]/20 text-[rgb(var(--neon-green))] border-2 border-[rgb(var(--neon-green))] mode-tab-active-green'
                        : 'bg-[rgb(var(--cyber-bg-elevated))] text-[rgb(var(--neon-green))]/70 border-2 border-[rgb(var(--neon-green))]/30 hover:border-[rgb(var(--neon-green))]/60'
                        }`}
                    >
                      LIQUIDITY
                    </button>
                    <button
                      onClick={() => setMode('other')}
                      className={`px-5 py-2.5 rounded-none font-display-cyber font-bold text-sm tracking-wider transition-transform duration-150 hover:scale-102 active:scale-98 ${mode === 'other'
                        ? 'bg-[rgb(var(--neon-cyan))]/20 text-[rgb(var(--neon-cyan))] border-2 border-[rgb(var(--neon-cyan))] shadow-[0_0_15px_rgba(0,230,255,0.4)]'
                        : 'bg-[rgb(var(--cyber-bg-elevated))] text-[rgb(var(--neon-green))]/70 border-2 border-[rgb(var(--neon-green))]/30 hover:border-[rgb(var(--neon-green))]/60'
                        }`}
                    >
                      OTHER
                    </button>
                  </div>

                  {/* Settings Button - Optimized */}
                  <button
                    onClick={() => setIsSettingsOpen(true)}
                    className="p-2.5 rounded-full bg-[rgb(var(--cyber-bg-elevated))] hover:bg-[rgb(var(--cyber-bg-elevated))]/70 border-2 border-[rgb(var(--neon-green))]/30 hover:border-[rgb(var(--neon-green))]/60 hover:shadow-[0_0_20px_rgba(0,255,170,0.3)] transition-all duration-150 hover:scale-105 active:scale-90 group"
                  >
                    <Settings className="w-5 h-5 text-[rgb(var(--neon-green))] transition-transform duration-300 group-hover:rotate-90" />
                  </button>
                </div>

                {/* Swap UI - Pool-based selection */}
                <div style={{ display: mode === 'swap' ? 'block' : 'none' }}>
                  {/* Pool Selector */}
                  <div className="mb-4">
                    <PoolSelector
                      selectedPool={selectedPool}
                      onSelect={setSelectedPool}
                    />
                  </div>

                  {/* Input Amount */}
                  <PoolAmountInput
                    label={`Swap ${swapDirection ? tokenASymbol : tokenBSymbol}`}
                    mintAddress={swapDirection
                      ? (selectedPool ? String(selectedPool.data.tokenAMint) : '')
                      : (selectedPool ? String(selectedPool.data.tokenBMint) : '')}
                    amount={fromAmount}
                    onAmountChange={handleSwapAmountChange}
                    balance={swapDirection ? tokenABalance.uiBalance : tokenBBalance.uiBalance}
                    decimals={swapDirection ? tokenADecimals : tokenBDecimals}
                    onMaxClick={() => {
                      const balance = swapDirection ? tokenABalance.uiBalance : tokenBBalance.uiBalance
                      const decimals = swapDirection ? tokenADecimals : tokenBDecimals
                      const maxAmount = formatAmount(balance, decimals)
                      setFromAmount(maxAmount)
                      throttledSwapCalc(maxAmount)
                      setSwapPercentage(100)
                    }}
                    disabled={!selectedPool}
                  />

                  {/* Swap Direction Arrow Button */}
                  <div className="flex justify-center my-3">
                    <button
                      onClick={() => {
                        setSwapDirection(!swapDirection)
                        setFromAmount('')
                        setToAmount('')
                        setSwapPercentage(0)
                      }}
                      className="p-2.5 rounded-full bg-[rgb(var(--neon-pink))]/20 border-2 border-[rgb(var(--neon-pink))]/40 hover:border-[rgb(var(--neon-pink))] hover:bg-[rgb(var(--neon-pink))]/30 hover:shadow-[0_0_20px_rgba(255,0,110,0.4)] transition-all duration-150 hover:scale-110 active:scale-95 group"
                    >
                      <ArrowDownUp className="w-5 h-5 text-[rgb(var(--neon-pink))] transition-transform duration-200 group-hover:rotate-180" />
                    </button>
                  </div>

                  {/* Output Amount (read-only) */}
                  <PoolAmountInput
                    label={`Receive ${swapDirection ? tokenBSymbol : tokenASymbol}`}
                    mintAddress={swapDirection
                      ? (selectedPool ? String(selectedPool.data.tokenBMint) : '')
                      : (selectedPool ? String(selectedPool.data.tokenAMint) : '')}
                    amount={toAmount}
                    onAmountChange={() => {}}
                    balance={swapDirection ? tokenBBalance.uiBalance : tokenABalance.uiBalance}
                    decimals={swapDirection ? tokenBDecimals : tokenADecimals}
                    disabled={true}
                  />

                  {/* Rate Display */}
                  {selectedPool && poolReserveX > 0 && poolReserveY > 0 && (
                    <div className="mt-4 p-3 border border-[rgb(var(--neon-pink))]/30 bg-[rgb(var(--neon-pink))]/5">
                      <div className="flex justify-between font-mono-cyber text-sm">
                        <span className="text-[rgb(var(--neon-pink))]/70">Rate:</span>
                        <span className="text-white">
                          1 {swapDirection ? tokenASymbol : tokenBSymbol} ≈{' '}
                          {formatAmount(swapDirection ? poolReserveY / poolReserveX : poolReserveX / poolReserveY, 6)}{' '}
                          {swapDirection ? tokenBSymbol : tokenASymbol}
                        </span>
                      </div>
                      <div className="flex justify-between font-mono-cyber text-xs mt-2">
                        <span className="text-[rgb(var(--neon-pink))]/50">Fee:</span>
                        <span className="text-[rgb(var(--neon-pink))]/70">0.3%</span>
                      </div>
                    </div>
                  )}

                  {/* Execute Swap Button */}
                  <button
                    onClick={() => {
                      if (!selectedPool || !fromAmount || !lpTokenBalance.lpMintAddress) return

                      const inputDecimals = swapDirection ? tokenADecimals : tokenBDecimals
                      const outputDecimals = swapDirection ? tokenBDecimals : tokenADecimals

                      const token0Amount = uiAmountToRaw(fromAmount, inputDecimals)
                      const expectedOutput = uiAmountToRaw(toAmount, outputDecimals)

                      // Apply slippage
                      const slippageMultiplier = BigInt(Math.round((100 - swapSlippage) * 100))
                      const token1MinAmount = (expectedOutput * slippageMultiplier) / BigInt(10000)

                      const expiration = BigInt(Math.floor(Date.now() / 1000) + 300)

                      swapMutation.mutate({
                        token0Mint: swapDirection
                          ? String(selectedPool.data.tokenAMint)
                          : String(selectedPool.data.tokenBMint),
                        token1Mint: swapDirection
                          ? String(selectedPool.data.tokenBMint)
                          : String(selectedPool.data.tokenAMint),
                        lpTokenMint: lpTokenBalance.lpMintAddress,
                        token0Amount,
                        token1MinAmount,
                        expiration,
                      })
                    }}
                    disabled={!selectedPool || !fromAmount || parseFloat(removeNumberFormatting(fromAmount)) <= 0 || swapMutation.isPending}
                    className="relative z-10 w-full mt-6 py-4 border-2 border-[rgb(var(--neon-pink))] bg-[rgb(var(--neon-pink))]/20 hover:bg-[rgb(var(--neon-pink))]/30 font-display-cyber font-black text-lg tracking-widest text-[rgb(var(--neon-pink))] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-150 hover:scale-[1.02] active:scale-[0.98] hover:shadow-[0_0_30px_rgba(255,0,110,0.5)]"
                  >
                    <span className="relative z-10">
                      {swapMutation.isPending ? (
                        <span className="flex items-center justify-center gap-2">
                          <Loader2 className="w-5 h-5 animate-spin" />
                          SWAPPING...
                        </span>
                      ) : (
                        '▶ EXECUTE_SWAP'
                      )}
                    </span>
                  </button>
                </div>

                {/* Liquidity UI - keep-alive with visibility toggle */}
                <div style={{ display: mode === 'liquidity' ? 'block' : 'none' }}>
                  {/* Add Liquidity UI */}
                  {/* Add/Remove Toggle Switch - Optimized */}
                  <div className="relative z-10 mb-4 flex border-2 border-[rgb(var(--neon-green))]/30 bg-[rgb(var(--cyber-bg-elevated))]">
                    <button
                      onClick={() => {
                        setLiquidityMode('add')
                        // Reset state when switching modes
                        setFromAmount('')
                        setToAmount('')
                        setAddPercentage(0)
                      }}
                      className={`relative flex-1 px-6 py-3 font-display-cyber font-bold text-sm tracking-wider transition-all duration-150 hover:scale-[1.02] active:scale-[0.98] ${liquidityMode === 'add'
                        ? 'bg-[rgb(var(--neon-violet))]/20 text-[rgb(var(--neon-violet))] border-2 border-[rgb(var(--neon-violet))] shadow-[0_0_15px_rgba(168,85,247,0.4)]'
                        : 'text-[rgb(var(--neon-green))]/70 border-2 border-transparent hover:border-[rgb(var(--neon-green))]/30'
                        }`}
                    >
                      <span className="relative z-10">[ADD]</span>
                    </button>
                    <button
                      onClick={() => {
                        setLiquidityMode('remove')
                        // Reset state when switching modes
                        setFromAmount('')
                        setToAmount('')
                        setRemovePercentage(0)
                      }}
                      className={`relative flex-1 px-6 py-3 font-display-cyber font-bold text-sm tracking-wider transition-all duration-150 hover:scale-[1.02] active:scale-[0.98] ${liquidityMode === 'remove'
                        ? 'bg-[rgb(var(--neon-orange))]/20 text-[rgb(var(--neon-orange))] border-2 border-[rgb(var(--neon-orange))] shadow-[0_0_15px_rgba(249,115,22,0.4)]'
                        : 'text-[rgb(var(--neon-green))]/70 border-2 border-transparent hover:border-[rgb(var(--neon-green))]/30'
                        }`}
                    >
                      <span className="relative z-10">[REMOVE]</span>
                    </button>
                  </div>

                  {/* Conditional UI based on liquidityMode */}
                  {liquidityMode === 'add' ? (
                    <>
                      {/* Pool Selector */}
                      <div className="mb-4">
                        <div className="font-mono-cyber text-xs text-[rgb(var(--neon-violet))]/70 tracking-widest mb-2">SELECT_POOL</div>
                        <PoolSelector
                          selectedPool={selectedPool}
                          onSelect={setSelectedPool}
                        />
                      </div>

                      {/* Zero-liquidity pool indicator */}
                      {selectedPool && isZeroLiquidityPool && (
                        <div className="mb-4 p-3 border-2 border-[rgb(var(--neon-cyan))]/40 bg-[rgb(var(--neon-cyan))]/5">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 bg-[rgb(var(--neon-cyan))] rounded-full animate-pulse" />
                            <span className="font-mono-cyber text-xs text-[rgb(var(--neon-cyan))] tracking-widest">
                              INITIALIZE_POOL
                            </span>
                          </div>
                          <p className="mt-1 font-mono-cyber text-[10px] text-white/60">
                            First deposit sets the price ratio. Enter amounts independently.
                          </p>
                        </div>
                      )}

                      {/* Token A Input */}
                      {selectedPool ? (
                        <PoolAmountInput
                          label="Token A"
                          mintAddress={selectedPool.data.tokenAMint}
                          amount={fromAmount}
                          onAmountChange={handleFromAmountChange}
                          balance={tokenABalance.uiBalance}
                          decimals={tokenADecimals}
                          onMaxClick={handleMaxTokenA}
                        />
                      ) : (
                        <div className="p-5 border-2 border-dashed border-[rgb(var(--neon-violet))]/30 bg-[rgb(var(--cyber-bg-card))] text-center">
                          <span className="font-mono-cyber text-[rgb(var(--neon-violet))]/50 text-sm">
                            [SELECT_POOL_FIRST]
                          </span>
                        </div>
                      )}

                      {/* Percentage Slider for Add - only show for pools with existing liquidity */}
                      {!isZeroLiquidityPool && (
                        <div className="mt-4">
                          <PercentageSlider
                            percentage={addPercentage}
                            onChange={handleAddPercentageChange}
                            color="violet"
                            label="ADD_AMOUNT"
                          />
                        </div>
                      )}

                      {/* Token B Input */}
                      <div className="mt-4">
                        {selectedPool ? (
                          <PoolAmountInput
                            label="Token B"
                            mintAddress={selectedPool.data.tokenBMint}
                            amount={toAmount}
                            onAmountChange={handleToAmountChange}
                            balance={tokenBBalance.uiBalance}
                            decimals={tokenBDecimals}
                            onMaxClick={handleMaxTokenB}
                          />
                        ) : (
                          <div className="p-5 border-2 border-dashed border-[rgb(var(--neon-violet))]/30 bg-[rgb(var(--cyber-bg-card))] text-center">
                            <span className="font-mono-cyber text-[rgb(var(--neon-violet))]/50 text-sm">
                              [SELECT_POOL_FIRST]
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Pool Share Info */}
                      <div className="relative z-10 mt-4 border-2 border-[rgb(var(--neon-violet))]/30 bg-[rgb(var(--neon-violet))]/5 p-4">
                        {/* Live indicator */}
                        <div className="absolute top-2 right-2 flex items-center gap-1">
                          <motion.div
                            animate={{ opacity: [0.5, 1, 0.5] }}
                            transition={{ repeat: Infinity, duration: 1.5 }}
                            className="w-2 h-2 bg-[rgb(var(--neon-violet))] rounded-full"
                          />
                          <span className="text-[8px] font-mono-cyber text-[rgb(var(--neon-violet))]/70">LIVE</span>
                        </div>

                        <div className="space-y-2 font-mono-cyber text-xs">
                          <div className="flex justify-between items-center">
                            <span className="text-[rgb(var(--neon-violet))]/70">LP_TOKENS:</span>
                            <span className="text-[rgb(var(--neon-violet))] font-bold text-lg">
                              +{fromAmount && toAmount
                                ? ((parseFloat(fromAmount) / poolReserveX) * 1000000).toFixed(6)
                                : '0.000000'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[rgb(var(--neon-violet))]/70">POOL_SHARE:</span>
                            <span className="text-[rgb(var(--neon-violet))]">
                              {fromAmount && toAmount
                                ? ((parseFloat(fromAmount) / poolReserveX) * 100).toFixed(3)
                                : '0.000'}% ↗
                            </span>
                          </div>
                          <div className="flex justify-between text-[10px]">
                            <span className="text-[rgb(var(--neon-violet))]/50">INIT_LP (√(x·y)):</span>
                            <span className="text-[rgb(var(--neon-violet))]/70">
                              {fromAmount && toAmount
                                ? Math.sqrt(parseFloat(fromAmount) * parseFloat(toAmount)).toFixed(6)
                                : '0.000000'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Add Liquidity Button - Optimized without infinite animation */}
                      <button
                        onClick={() => {
                          if (!selectedPool || !fromAmount || !toAmount) return
                          // Use string-based conversion to avoid floating-point precision loss
                          const tokenAAmount = uiAmountToRaw(fromAmount, tokenADecimals)
                          const tokenBAmount = uiAmountToRaw(toAmount, tokenBDecimals)
                          // Calculate min amounts with liquidity slippage using bigint arithmetic
                          // Multiply by (100 - slippage) then divide by 100 to avoid float conversion
                          const slippageBasisPoints = BigInt(Math.round((100 - liquiditySlippage) * 100))
                          const tokenAMin = (tokenAAmount * slippageBasisPoints) / BigInt(10000)
                          const tokenBMin = (tokenBAmount * slippageBasisPoints) / BigInt(10000)
                          // Set expiration to 5 minutes from now
                          const expiration = BigInt(Math.floor(Date.now() / 1000) + 300)

                          depositMutation.mutate({
                            tokenAMint: selectedPool.data.tokenAMint,
                            tokenBMint: selectedPool.data.tokenBMint,
                            tokenAAmountDesired: tokenAAmount,
                            tokenBAmountDesired: tokenBAmount,
                            tokenAAmountMin: tokenAMin,
                            tokenBAmountMin: tokenBMin,
                            expiration,
                          })
                        }}
                        disabled={!selectedPool || !fromAmount || !toAmount || depositMutation.isPending}
                        className="relative z-10 w-full mt-6 py-4 border-2 border-[rgb(var(--neon-violet))] bg-[rgb(var(--neon-violet))]/20 hover:bg-[rgb(var(--neon-violet))]/30 font-display-cyber font-black text-lg tracking-widest text-[rgb(var(--neon-violet))] overflow-hidden disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-150 hover:scale-[1.02] active:scale-[0.98] hover:shadow-[0_0_30px_rgba(168,85,247,0.5)] flex items-center justify-center gap-2"
                      >
                        {depositMutation.isPending ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            <span className="relative z-10">[PROCESSING...]</span>
                          </>
                        ) : (
                          <span className="relative z-10">▶ EXECUTE_DEPOSIT</span>
                        )}
                      </button>
                    </>
                  ) : (
                    <>
                      {/* Remove Liquidity UI */}
                      {/* LP Token Balance */}
                      <div className="relative z-10 mb-4 p-4 border-2 border-[rgb(var(--neon-cyan))]/30 bg-[rgb(var(--neon-cyan))]/5">
                        <div className="text-xs font-mono-cyber text-[rgb(var(--neon-cyan))]/80 tracking-widest mb-1">LP_BALANCE:</div>
                        <div className="flex items-baseline gap-2">
                          <div className="text-3xl font-mono-cyber font-bold text-white">
                            {lpTokenBalance.isLoading ? '...' : formatAmount(lpTokenBalance.uiBalance, 6)}
                          </div>
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleRemovePercentageChange(100)}
                            className="text-xs font-mono-cyber text-[rgb(var(--neon-orange))] border border-[rgb(var(--neon-orange))]/40 px-2 py-0.5 hover:bg-[rgb(var(--neon-orange))]/10"
                          >
                            [MAX]
                          </motion.button>
                        </div>
                      </div>

                      {/* Percentage Slider */}
                      <div className="relative z-10 mb-4 space-y-3">
                        <div className="flex justify-between font-mono-cyber text-sm">
                          <span className="text-[rgb(var(--neon-orange))]/70 tracking-wider">WITHDRAW_AMOUNT:</span>
                          <span className="text-[rgb(var(--neon-orange))] font-bold">{removePercentage}%</span>
                        </div>

                        {/* Visual block representation */}
                        <div className="relative">
                          <div className="relative h-6 bg-[rgb(var(--neon-orange))]/10 overflow-hidden">
                            <div
                              className="h-full w-full bg-[rgb(var(--neon-orange))]"
                              style={{
                                transform: `scaleX(${removePercentage / 100})`,
                                transformOrigin: 'left',
                                willChange: 'transform',
                                boxShadow: '0 0 8px rgba(249,115,22,0.6)',
                                // Apple-style smooth transition
                                transition: 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)'
                              }}
                            />
                          </div>

                          {/* Actual slider (invisible but functional) */}
                          <input
                            type="range"
                            min="0"
                            max="100"
                            step="1"
                            value={removePercentage}
                            onChange={(e) => handleRemovePercentageChange(Number(e.target.value))}
                            className="absolute inset-0 w-full opacity-0 cursor-pointer"
                          />
                        </div>

                        {/* Quick percentage buttons */}
                        <div className="flex gap-2">
                          {[25, 50, 75, 100].map((pct) => (
                            <button
                              key={pct}
                              onClick={() => handleRemovePercentageChange(pct)}
                              className="flex-1 px-3 py-2 border border-[rgb(var(--neon-orange))]/30 font-mono-cyber text-sm text-[rgb(var(--neon-orange))] hover:bg-[rgb(var(--neon-orange))]/10 hover:border-[rgb(var(--neon-orange))]/60 transition-transform duration-100 hover:scale-105 active:scale-95"
                            >
                              [{pct}%]
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Withdrawal Preview */}
                      <div className="relative z-10 border-4 border-double border-[rgb(var(--neon-orange))]/40 p-4 bg-[rgb(var(--neon-orange))]/5">
                        <div className="absolute -top-3 left-4 bg-[rgb(var(--cyber-bg-card))] px-2">
                          <span className="font-mono-cyber text-xs text-[rgb(var(--neon-orange))] tracking-widest">
                            WITHDRAWAL_PREVIEW
                          </span>
                        </div>

                        <div className="space-y-3 font-mono-cyber text-sm mt-2">
                          <div className="flex justify-between items-center">
                            <span className="text-[rgb(var(--neon-orange))]/70">{tokenASymbol}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-white font-bold">→ {fromAmount || '0.00'}</span>
                              <span className="text-[rgb(var(--neon-orange))] text-xs">
                                [{removePercentage}%]
                              </span>
                            </div>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-[rgb(var(--neon-orange))]/70">{tokenBSymbol}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-white font-bold">→ {toAmount || '0.00'}</span>
                              <span className="text-[rgb(var(--neon-orange))] text-xs">
                                [{removePercentage}%]
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Remove Liquidity Button - Optimized without infinite animation */}
                      <div className="relative z-10 space-y-2 mt-6">
                        <button
                          onClick={() => {
                            if (!selectedPool || removePercentage === 0 || !lpTokenBalance.hasLpTokens) return

                            // Calculate LP tokens to burn
                            const lpAmountToBurn = uiAmountToRaw(
                              formatAmount(lpTokenBalance.uiBalance * removePercentage / 100, lpTokenBalance.decimals),
                              lpTokenBalance.decimals
                            )

                            // Get expected output amounts (already calculated by slider)
                            const rawAmountA = uiAmountToRaw(fromAmount, tokenADecimals)
                            const rawAmountB = uiAmountToRaw(toAmount, tokenBDecimals)

                            // Apply slippage tolerance (convert liquiditySlippage percentage to minimum)
                            // If slippage is 1%, we want 99% of expected = (100-1)/100 = 0.99
                            const slippageMultiplier = BigInt(Math.round((100 - liquiditySlippage) * 100))
                            const amountAMin = (rawAmountA * slippageMultiplier) / BigInt(10000)
                            const amountBMin = (rawAmountB * slippageMultiplier) / BigInt(10000)

                            // 5 minute expiration
                            const expiration = BigInt(Math.floor(Date.now() / 1000) + 300)

                            withdrawMutation.mutate({
                              tokenAMint: String(selectedPool.data.tokenAMint),
                              tokenBMint: String(selectedPool.data.tokenBMint),
                              lpAmountToBurn,
                              amountAMin,
                              amountBMin,
                              expiration,
                            })
                          }}
                          disabled={!selectedPool || removePercentage === 0 || !lpTokenBalance.hasLpTokens || withdrawMutation.isPending}
                          className="relative w-full py-4 border-2 border-[rgb(var(--neon-orange))] bg-[rgb(var(--neon-orange))]/20 hover:bg-[rgb(var(--neon-orange))]/30 font-display-cyber font-black text-lg tracking-widest text-[rgb(var(--neon-orange))] overflow-hidden disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-150 hover:scale-[1.02] active:scale-[0.98] hover:shadow-[0_0_30px_rgba(249,115,22,0.5)]"
                        >
                          <span className="relative z-10">
                            {withdrawMutation.isPending ? (
                              <span className="flex items-center justify-center gap-2">
                                <Loader2 className="w-5 h-5 animate-spin" />
                                PROCESSING...
                              </span>
                            ) : (
                              '▶ EXECUTE_WITHDRAWAL'
                            )}
                          </span>
                        </button>

                        {/* Warning */}
                        <div className="flex items-center gap-2 justify-center font-mono-cyber text-xs text-[rgb(var(--neon-orange))]/70">
                          <span>⚠</span>
                          <span className="tracking-wider">WARNING: IRREVERSIBLE_OPERATION</span>
                          <span>⚠</span>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Other UI - Pool Operations */}
                <div style={{ display: mode === 'other' ? 'block' : 'none' }}>
                  {/* Header */}
                  <div className="relative z-10 mb-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-[rgb(var(--neon-cyan))] font-display-cyber font-bold text-lg tracking-wider flex items-center gap-2">
                          <span className="text-2xl">⚙</span> POOL_OPERATIONS
                        </h3>
                        <p className="text-[rgb(var(--neon-green))]/50 text-xs mt-1 font-mono-cyber">
                          Advanced pool maintenance functions (Uniswap V2 style)
                        </p>
                      </div>
                      <button
                        onClick={() => setIsCreatePoolOpen(true)}
                        disabled={!account}
                        className="flex items-center gap-2 px-4 py-2.5 border-2 border-[rgb(var(--neon-cyan))]/50 bg-[rgb(var(--neon-cyan))]/10 hover:border-[rgb(var(--neon-cyan))] hover:bg-[rgb(var(--neon-cyan))]/20 hover:shadow-[0_0_20px_rgba(0,230,255,0.4)] font-mono-cyber text-sm text-[rgb(var(--neon-cyan))] tracking-widest transition-all duration-150 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                      >
                        <Plus className="w-4 h-4" />
                        [CREATE_POOL]
                      </button>
                    </div>
                  </div>

                  {/* Pool Status Table */}
                  <div className="relative z-10 mb-6 border-2 border-[rgb(var(--neon-cyan))]/30 bg-[rgb(var(--cyber-bg-elevated))]">
                    <div className="px-4 py-3 border-b border-[rgb(var(--neon-cyan))]/20">
                      <h4 className="text-[rgb(var(--neon-cyan))] font-display-cyber font-bold text-sm tracking-wider">POOL_STATUS</h4>
                    </div>
                    <div className="p-4">
                      {/* Table Header */}
                      <div className="grid grid-cols-4 gap-2 mb-3 text-[10px] font-mono-cyber text-[rgb(var(--neon-cyan))]/60 tracking-wider">
                        <div>TOKEN</div>
                        <div className="text-right">BALANCE</div>
                        <div className="text-right">RESERVE</div>
                        <div className="text-right">DELTA</div>
                      </div>
                      {/* Token A Row */}
                      <div className="grid grid-cols-4 gap-2 py-2 border-t border-[rgb(var(--neon-cyan))]/10 font-mono-cyber text-sm">
                        <div className="text-white font-bold">{tokenASymbol}</div>
                        <div className="text-right text-white">{tokenBalanceX.toLocaleString()}</div>
                        <div className="text-right text-[rgb(var(--neon-green))]/70">{poolReserveX.toLocaleString()}</div>
                        <div className={`text-right font-bold ${deltaX > 0 ? 'text-[rgb(var(--neon-green))]' : deltaX < 0 ? 'text-[rgb(var(--neon-orange))]' : 'text-white/50'}`}>
                          {deltaX > 0 ? '+' : ''}{deltaX.toLocaleString()}
                        </div>
                      </div>
                      {/* Token B Row */}
                      <div className="grid grid-cols-4 gap-2 py-2 border-t border-[rgb(var(--neon-cyan))]/10 font-mono-cyber text-sm">
                        <div className="text-white font-bold">{tokenBSymbol}</div>
                        <div className="text-right text-white">{tokenBalanceY.toLocaleString()}</div>
                        <div className="text-right text-[rgb(var(--neon-green))]/70">{poolReserveY.toLocaleString()}</div>
                        <div className={`text-right font-bold ${deltaY > 0 ? 'text-[rgb(var(--neon-green))]' : deltaY < 0 ? 'text-[rgb(var(--neon-orange))]' : 'text-white/50'}`}>
                          {deltaY > 0 ? '+' : ''}{deltaY.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* SYNC Card */}
                  <div className="relative z-10 mb-4 p-5 border-2 border-[rgb(var(--neon-cyan))]/30 bg-[rgb(var(--neon-cyan))]/5">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-full bg-[rgb(var(--neon-cyan))]/20 border border-[rgb(var(--neon-cyan))]/50 flex items-center justify-center">
                        <span className="text-[rgb(var(--neon-cyan))] text-lg">↻</span>
                      </div>
                      <h4 className="text-[rgb(var(--neon-cyan))] font-display-cyber font-bold text-base tracking-wider">SYNC</h4>
                    </div>
                    <div className="space-y-2 mb-4 font-mono-cyber text-sm">
                      <p className="text-white/80">
                        Updates reserves to match actual token balances.
                      </p>
                      <p className="text-[rgb(var(--neon-green))]/60 text-xs">
                        Use when tokens are sent directly to the pool contract.
                      </p>
                    </div>
                    {/* Sync Preview */}
                    <div className="p-3 bg-[rgb(var(--cyber-bg-deep))] border border-[rgb(var(--neon-cyan))]/20 mb-4 space-y-1">
                      <p className="font-mono-cyber text-[10px] text-[rgb(var(--neon-cyan))]/70 mb-2">AFTER_SYNC:</p>
                      <div className="flex justify-between font-mono-cyber text-xs">
                        <span className="text-white/60">{tokenASymbol} reserve:</span>
                        <span className={deltaX !== 0 ? 'text-[rgb(var(--neon-green))]' : 'text-white/50'}>
                          {poolReserveX.toLocaleString()} → {tokenBalanceX.toLocaleString()}
                          {deltaX !== 0 && <span className="text-[rgb(var(--neon-green))] ml-1">({deltaX > 0 ? '+' : ''}{deltaX})</span>}
                        </span>
                      </div>
                      <div className="flex justify-between font-mono-cyber text-xs">
                        <span className="text-white/60">{tokenBSymbol} reserve:</span>
                        <span className={deltaY !== 0 ? 'text-[rgb(var(--neon-green))]' : 'text-white/50'}>
                          {deltaY !== 0 ? `${poolReserveY.toLocaleString()} → ${tokenBalanceY.toLocaleString()}` : 'unchanged'}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        if (!selectedPool) return
                        syncMutation.mutate({
                          tokenAMint: String(selectedPool.data.tokenAMint),
                          tokenBMint: String(selectedPool.data.tokenBMint),
                        })
                      }}
                      disabled={!selectedPool || syncMutation.isPending}
                      className="w-full py-3 border-2 border-[rgb(var(--neon-cyan))] bg-[rgb(var(--neon-cyan))]/20 hover:bg-[rgb(var(--neon-cyan))]/30 font-display-cyber font-bold text-sm tracking-widest text-[rgb(var(--neon-cyan))] transition-all duration-150 hover:scale-[1.02] active:scale-[0.98] hover:shadow-[0_0_20px_rgba(0,230,255,0.4)] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                    >
                      {syncMutation.isPending ? (
                        <span className="flex items-center justify-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          SYNCING...
                        </span>
                      ) : (
                        '▶ EXECUTE_SYNC'
                      )}
                    </button>
                  </div>

                  {/* SKIM Card */}
                  <div className="relative z-10 mb-4 p-5 border-2 border-[rgb(var(--neon-cyan))]/30 bg-[rgb(var(--neon-cyan))]/5">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-full bg-[rgb(var(--neon-cyan))]/20 border border-[rgb(var(--neon-cyan))]/50 flex items-center justify-center">
                        <span className="text-[rgb(var(--neon-cyan))] text-lg">↗</span>
                      </div>
                      <h4 className="text-[rgb(var(--neon-cyan))] font-display-cyber font-bold text-base tracking-wider">SKIM</h4>
                    </div>
                    <div className="space-y-2 mb-4 font-mono-cyber text-sm">
                      <p className="text-white/80">
                        Withdraw excess tokens to <span className="text-[rgb(var(--neon-green))] font-bold">YOUR WALLET</span>.
                      </p>
                      <p className="text-[rgb(var(--neon-green))]/60 text-xs">
                        Any token balance exceeding the reserve is sent directly to you.
                      </p>
                    </div>
                    {/* Skim Preview */}
                    <div className="p-3 bg-[rgb(var(--cyber-bg-deep))] border border-[rgb(var(--neon-cyan))]/20 mb-4 space-y-1">
                      <p className="font-mono-cyber text-[10px] text-[rgb(var(--neon-cyan))]/70 mb-2">YOU_WILL_RECEIVE:</p>
                      <div className="flex justify-between font-mono-cyber text-xs">
                        <span className="text-white/60">{tokenASymbol}:</span>
                        <span className={deltaX > 0 ? 'text-[rgb(var(--neon-green))] font-bold' : 'text-white/50'}>
                          {deltaX > 0 ? `+${deltaX.toLocaleString()} → your wallet` : '0 (no excess)'}
                        </span>
                      </div>
                      <div className="flex justify-between font-mono-cyber text-xs">
                        <span className="text-white/60">{tokenBSymbol}:</span>
                        <span className={deltaY > 0 ? 'text-[rgb(var(--neon-green))] font-bold' : 'text-white/50'}>
                          {deltaY > 0 ? `+${deltaY.toLocaleString()} → your wallet` : '0 (no excess)'}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        if (!selectedPool) return
                        skimMutation.mutate({
                          tokenAMint: String(selectedPool.data.tokenAMint),
                          tokenBMint: String(selectedPool.data.tokenBMint),
                        })
                      }}
                      disabled={!selectedPool || (deltaX <= 0 && deltaY <= 0) || skimMutation.isPending}
                      className="w-full py-3 border-2 border-[rgb(var(--neon-cyan))] bg-[rgb(var(--neon-cyan))]/20 hover:bg-[rgb(var(--neon-cyan))]/30 font-display-cyber font-bold text-sm tracking-widest text-[rgb(var(--neon-cyan))] transition-all duration-150 hover:scale-[1.02] active:scale-[0.98] hover:shadow-[0_0_20px_rgba(0,230,255,0.4)] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                    >
                      {skimMutation.isPending ? (
                        <span className="flex items-center justify-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          SKIMMING...
                        </span>
                      ) : (
                        '▶ EXECUTE_SKIM'
                      )}
                    </button>
                  </div>
                </div>

                {/* Transaction Details */}
                <div className="relative z-10 mt-4 pt-4 border-t border-[rgb(var(--neon-green))]/20">
                  <div className="space-y-2 text-sm font-mono-cyber">
                    <div className="flex justify-between items-center">
                      <span className="text-[rgb(var(--neon-green))]/70">EXCHANGE_RATE:</span>
                      <span className="text-white font-medium">
                        1 {tokenASymbol} ≈ {exchangeRate.toFixed(2)} {tokenBSymbol}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[rgb(var(--neon-green))]/70">SLIPPAGE:</span>
                      <span className="text-white font-medium">{mode === 'swap' ? swapSlippage : liquiditySlippage}%</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[rgb(var(--neon-green))]/70">EST_FEE:</span>
                      <span className="text-white font-medium">0.001 SOL</span>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Info Text */}
              <p className="text-center text-[rgb(var(--neon-green))]/50 text-xs mt-6 font-mono-cyber tracking-wider">
                POWERED_BY: CONSTANT_PRODUCT_AMM
              </p>
            </div>

            {/* Right: Bonding Curve Graph */}
            <div className="w-full lg:max-w-[550px] lg:shrink-0">
              <BondingCurveGraph
                fromToken={fromToken}
                toToken={toToken}
                fromAmount={fromAmount}
                toAmount={toAmount}
                mode={mode}
                liquidityMode={liquidityMode}
                selectedPool={selectedPool}
                tokenADecimals={tokenADecimals}
                tokenBDecimals={tokenBDecimals}
                liquiditySlippage={liquiditySlippage}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <TokenSelectModal
        isOpen={isFromTokenModalOpen}
        onClose={() => setIsFromTokenModalOpen(false)}
        onSelect={setFromToken}
        currentToken={fromToken}
      />

      <TokenSelectModal
        isOpen={isToTokenModalOpen}
        onClose={() => setIsToTokenModalOpen(false)}
        onSelect={setToToken}
        currentToken={toToken}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        swapSlippage={swapSlippage}
        setSwapSlippage={setSwapSlippage}
        liquiditySlippage={liquiditySlippage}
        setLiquiditySlippage={setLiquiditySlippage}
      />

      <CreatePoolModalWithMutation
        isOpen={isCreatePoolOpen}
        onClose={() => setIsCreatePoolOpen(false)}
      />
    </div>
  )
}

export default React.memo(DashboardFeature)
