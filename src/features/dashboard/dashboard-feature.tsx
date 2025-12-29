import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowDownUp, Settings, Search } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { BondingCurveGraph } from './components/bonding-curve-graph'
import { formatNumberWithCommas, removeNumberFormatting } from '@/lib/utils'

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

// Bioluminescent Particles Background
function BioluminescentParticles() {
  const particles = Array.from({ length: 20 }, (_, i) => ({
    id: i,
    size: Math.random() * 8 + 4,
    left: Math.random() * 100,
    delay: Math.random() * 15,
    duration: Math.random() * 20 + 25,
  }))

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((particle) => (
        <div
          key={particle.id}
          className="absolute rounded-full bg-cyan-400/40 animate-float-up blur-sm"
          style={{
            width: `${particle.size}px`,
            height: `${particle.size}px`,
            left: `${particle.left}%`,
            animationDelay: `${particle.delay}s`,
            animationDuration: `${particle.duration}s`,
            boxShadow: '0 0 20px rgba(0, 255, 255, 0.6)',
          }}
        />
      ))}
      {/* Larger glowing orbs */}
      {Array.from({ length: 5 }, (_, i) => ({
        id: i,
        size: Math.random() * 60 + 40,
        left: Math.random() * 100,
        top: Math.random() * 100,
      })).map((orb) => (
        <div
          key={`orb-${orb.id}`}
          className="absolute rounded-full bg-cyan-500/10 animate-glow-pulse blur-2xl"
          style={{
            width: `${orb.size}px`,
            height: `${orb.size}px`,
            left: `${orb.left}%`,
            top: `${orb.top}%`,
          }}
        />
      ))}
    </div>
  )
}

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
      <DialogContent className="max-w-md max-h-[85vh] flex flex-col gap-0 p-0 bg-teal-950/95 backdrop-blur-2xl border-2 border-cyan-500/30 shadow-[0_0_60px_rgba(0,255,255,0.3)]">
        {/* Header - Fixed */}
        <DialogHeader className="p-6 pb-4">
          <DialogTitle className="text-2xl font-bold text-white">Select Token</DialogTitle>
        </DialogHeader>

        {/* Search - Fixed */}
        <div className="px-6 pb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-cyan-400" />
            <motion.input
              whileFocus={{ scale: 1.02 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
              type="search"
              placeholder="Search token..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-teal-900/50 border border-cyan-500/30 rounded-xl text-white placeholder:text-cyan-400/50 focus:outline-none focus:border-cyan-400/60 focus:shadow-[0_0_20px_rgba(0,255,255,0.2)] transition-spring-fast"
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
                whileHover={{ scale: 1.02, x: 4 }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: "spring", stiffness: 500, damping: 30 }}
                className={`w-full px-4 py-3 rounded-xl text-left flex items-center justify-between ${
                  currentToken.symbol === token.symbol
                    ? 'bg-cyan-500/20 border border-cyan-400/50'
                    : 'bg-teal-900/30 border border-cyan-500/20'
                }`}
              >
                <div>
                  <div className="text-white font-semibold text-lg">{token.symbol}</div>
                  <div className="text-cyan-300/70 text-sm">{token.name}</div>
                </div>
                <div className="text-cyan-400/80 text-sm">{token.balance}</div>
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
  slippage: number
  setSlippage: (value: number) => void
}

function SettingsModal({ isOpen, onClose, slippage, setSlippage }: SettingsModalProps) {
  const [customSlippage, setCustomSlippage] = useState('')

  const presetSlippages = [0.1, 0.5, 1.0]

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-sm max-h-[85vh] overflow-y-auto bg-teal-950/95 backdrop-blur-2xl border-2 border-cyan-500/30 shadow-[0_0_60px_rgba(0,255,255,0.3)]">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-white">Settings</DialogTitle>
        </DialogHeader>

        <div>
          <label className="text-cyan-300 text-sm font-medium mb-3 block">
            Slippage Tolerance
          </label>

          {/* Preset Slippage Buttons */}
          <div className="grid grid-cols-3 gap-2 mb-3">
            {presetSlippages.map((preset) => (
              <motion.button
                key={preset}
                onClick={() => {
                  setSlippage(preset)
                  setCustomSlippage('')
                }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: "spring", stiffness: 500, damping: 25 }}
                className={`py-2 px-3 rounded-lg font-semibold ${
                  slippage === preset
                    ? 'bg-pink-500 text-white shadow-[0_0_20px_rgba(255,20,147,0.5)]'
                    : 'bg-teal-900/50 text-cyan-300 border border-cyan-500/30 hover:bg-teal-800/50 hover:border-cyan-400/50'
                }`}
              >
                {preset}%
              </motion.button>
            ))}
          </div>

          {/* Custom Slippage Input */}
          <div className="relative">
            <input
              type="number"
              placeholder="Custom"
              value={customSlippage}
              onChange={(e) => {
                setCustomSlippage(e.target.value)
                const value = parseFloat(e.target.value)
                if (!isNaN(value) && value > 0) {
                  setSlippage(value)
                }
              }}
              className="w-full px-4 py-2 bg-teal-900/50 border border-cyan-500/30 rounded-lg text-white placeholder:text-cyan-400/50 focus:outline-none focus:border-cyan-400/60 focus:shadow-[0_0_20px_rgba(0,255,255,0.2)] transition-spring-fast"
              step="0.1"
              min="0.1"
              max="50"
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-cyan-400/70">
              %
            </span>
          </div>
        </div>

        {/* Info */}
        <p className="text-cyan-300/60 text-xs mt-2">
          Your transaction will revert if the price changes unfavorably by more than this
          percentage.
        </p>
      </DialogContent>
    </Dialog>
  )
}

// Token Input Component
interface TokenInputProps {
  label: string
  selectedToken: typeof MOCK_TOKENS[0]
  amount: string
  onAmountChange: (amount: string) => void
  onTokenClick: () => void
}

function TokenInput({ label, selectedToken, amount, onAmountChange, onTokenClick }: TokenInputProps) {
  return (
    <motion.div
      whileHover={{
        borderColor: "rgba(34, 211, 238, 0.6)",
        boxShadow: "0 0 30px rgba(0, 255, 255, 0.2)"
      }}
      transition={{ type: "spring", stiffness: 400, damping: 20 }}
      className="backdrop-blur-2xl bg-teal-900/40 border-2 border-cyan-500/40 rounded-2xl p-5 overflow-hidden"
    >
      <div className="flex justify-between items-center mb-3">
        <span className="text-cyan-300/90 text-sm font-semibold">{label}</span>
        <span className="text-cyan-400/70 text-xs">Balance: {selectedToken.balance}</span>
      </div>

      <div className="flex items-center gap-3">
        <motion.button
          onClick={onTokenClick}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          transition={{ type: "spring", stiffness: 500, damping: 25 }}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-800/60 hover:bg-teal-700/70 border-2 border-cyan-400/50 hover:border-cyan-300/70 hover:shadow-[0_0_15px_rgba(0,255,255,0.3)]"
        >
          {/* Token Icon */}
          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center text-white text-xs font-bold shadow-lg">
            {selectedToken.symbol[0]}
          </div>

          <span className="text-white font-bold text-lg">{selectedToken.symbol}</span>
          <svg
            className="w-4 h-4 text-cyan-300"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </motion.button>

        <input
          type="text"
          inputMode="decimal"
          value={formatNumberWithCommas(amount)}
          onChange={(e) => onAmountChange(e.target.value)}
          placeholder="0.00"
          className="flex-1 min-w-0 bg-transparent text-white text-3xl font-bold outline-none placeholder:text-teal-500/40 text-right"
        />
      </div>
    </motion.div>
  )
}

// Main Dashboard Component
export default function DashboardFeature() {
  // Mode state
  const [mode, setMode] = useState<'swap' | 'liquidity'>('swap')
  const [liquidityMode, setLiquidityMode] = useState<'add' | 'remove'>('add')
  const [removePercentage, setRemovePercentage] = useState(0)

  const [fromToken, setFromToken] = useState(MOCK_TOKENS[0])
  const [toToken, setToToken] = useState(MOCK_TOKENS[1])
  const [fromAmount, setFromAmount] = useState('')
  const [toAmount, setToAmount] = useState('')
  const [isRotated, setIsRotated] = useState(false)
  const [slippage, setSlippage] = useState(0.5)

  // Modal states
  const [isFromTokenModalOpen, setIsFromTokenModalOpen] = useState(false)
  const [isToTokenModalOpen, setIsToTokenModalOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  // Mock exchange rate and pool reserves
  const exchangeRate = 145.32
  const poolReserveX = 50000 // Token A reserves
  const poolReserveY = 7266000 // Token B reserves

  // Calculate output amount for Swap mode or proportional amount for Liquidity mode
  const handleFromAmountChange = (amount: string) => {
    // Remove commas for parsing
    const cleanAmount = removeNumberFormatting(amount)

    // Validate input (allow numbers, single decimal point, and empty string)
    if (cleanAmount !== '' && !/^\d*\.?\d*$/.test(cleanAmount)) {
      return // Invalid input, ignore
    }

    // Store clean value
    setFromAmount(cleanAmount)

    const numAmount = parseFloat(cleanAmount)

    if (!isNaN(numAmount)) {
      if (mode === 'swap') {
        // Swap mode: use constant product formula with 0.3% fee (Uniswap V2 style)
        const inputWithFee = numAmount * 0.997
        const newX = poolReserveX + inputWithFee
        const newY = (poolReserveX * poolReserveY) / newX
        const output = poolReserveY - newY
        setToAmount(output.toFixed(2))
      } else {
        // Liquidity mode: proportional calculation (Δy = (y/x) * Δx)
        const proportionalAmount = (poolReserveY / poolReserveX) * numAmount
        setToAmount(proportionalAmount.toFixed(2))
      }
    } else {
      setToAmount('')
    }
  }

  // Handle Token B amount change in Liquidity mode (reverse calculation)
  const handleToAmountChange = (amount: string) => {
    // Remove commas for parsing
    const cleanAmount = removeNumberFormatting(amount)

    // Validate input
    if (cleanAmount !== '' && !/^\d*\.?\d*$/.test(cleanAmount)) {
      return
    }

    setToAmount(cleanAmount)

    if (mode === 'liquidity' && liquidityMode === 'add') {
      const numAmount = parseFloat(cleanAmount)
      if (!isNaN(numAmount)) {
        // Reverse proportional calculation (Δx = (x/y) * Δy)
        const proportionalAmount = (poolReserveX / poolReserveY) * numAmount
        setFromAmount(proportionalAmount.toFixed(6))
      } else {
        setFromAmount('')
      }
    }
  }

  // Handle Remove Liquidity percentage change
  const handleRemovePercentageChange = (percentage: number) => {
    setRemovePercentage(percentage)

    // Mock data for now
    const userLPTokens = 1234.56
    const totalSupply = 100000

    const lpTokensToRemove = userLPTokens * (percentage / 100)
    const shareOfPool = lpTokensToRemove / totalSupply

    const tokenAAmount = poolReserveX * shareOfPool
    const tokenBAmount = poolReserveY * shareOfPool

    setFromAmount(tokenAAmount.toFixed(6))
    setToAmount(tokenBAmount.toFixed(2))
  }

  // Swap tokens
  const handleSwap = () => {
    setIsRotated(!isRotated)
    const tempToken = fromToken
    setFromToken(toToken)
    setToToken(tempToken)

    const tempAmount = fromAmount
    setFromAmount(toAmount)
    setToAmount(tempAmount)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-900 via-slate-900 to-purple-900 animate-gradient">
      {/* Bioluminescent Particles */}
      <BioluminescentParticles />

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
            className="backdrop-blur-2xl bg-teal-900/30 border-2 border-cyan-500/40 rounded-3xl p-6 shadow-[0_0_80px_rgba(0,255,255,0.15)] hover:shadow-[0_0_100px_rgba(0,255,255,0.25)] transition-spring w-full lg:w-[520px] lg:min-h-[650px]"
          >
            {/* Header with Mode Tabs */}
            <div className="flex justify-between items-center mb-6">
              {/* Mode Tabs */}
              <div className="flex gap-2">
                <motion.button
                  onClick={() => setMode('swap')}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ type: "spring", stiffness: 500, damping: 25 }}
                  className={`px-5 py-2.5 rounded-xl font-bold text-lg transition-spring ${
                    mode === 'swap'
                      ? 'bg-gradient-to-r from-pink-500 to-pink-600 text-white shadow-[0_0_20px_rgba(255,20,147,0.5)]'
                      : 'bg-teal-800/50 text-cyan-300 border-2 border-cyan-500/40 hover:border-cyan-400/60'
                  }`}
                >
                  Swap
                </motion.button>
                <motion.button
                  onClick={() => setMode('liquidity')}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ type: "spring", stiffness: 500, damping: 25 }}
                  className={`px-5 py-2.5 rounded-xl font-bold text-lg transition-spring ${
                    mode === 'liquidity'
                      ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white shadow-[0_0_20px_rgba(34,197,94,0.5)]'
                      : 'bg-teal-800/50 text-cyan-300 border-2 border-cyan-500/40 hover:border-cyan-400/60'
                  }`}
                >
                  Manage Liquidity
                </motion.button>
              </div>

              {/* Settings Button */}
              <motion.button
                onClick={() => setIsSettingsOpen(true)}
                whileHover={{ scale: 1.1, rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                transition={{ type: "spring", stiffness: 500, damping: 25 }}
                className="p-2.5 rounded-xl bg-teal-800/50 hover:bg-teal-700/60 border-2 border-cyan-500/40 hover:border-cyan-400/60 hover:shadow-[0_0_20px_rgba(0,255,255,0.3)]"
              >
                <Settings className="w-5 h-5 text-cyan-300" />
              </motion.button>
            </div>

            {/* Conditional UI based on mode */}
            {mode === 'swap' ? (
              <>
                {/* From Token Input */}
                <TokenInput
                  label="From"
                  selectedToken={fromToken}
                  amount={fromAmount}
                  onAmountChange={handleFromAmountChange}
                  onTokenClick={() => setIsFromTokenModalOpen(true)}
                />

                {/* Swap Arrow Button */}
                <div className="flex justify-center -my-4 relative z-20">
                  <motion.button
                    animate={{ rotate: isRotated ? 180 : 0 }}
                    whileHover={{ scale: 1.15 }}
                    whileTap={{ scale: 0.95 }}
                    transition={{ type: "spring", stiffness: 400, damping: 20 }}
                    onClick={handleSwap}
                    className="p-3 rounded-xl bg-gradient-to-r from-pink-500 to-pink-600 hover:from-pink-600 hover:to-pink-700 border-4 border-teal-900/50 shadow-lg hover:shadow-[0_0_30px_rgba(255,20,147,0.6)]"
                  >
                    <ArrowDownUp className="w-5 h-5 text-white" />
                  </motion.button>
                </div>

                {/* To Token Input */}
                <TokenInput
                  label="To"
                  selectedToken={toToken}
                  amount={toAmount}
                  onAmountChange={setToAmount}
                  onTokenClick={() => setIsToTokenModalOpen(true)}
                />

                {/* Swap Button */}
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ type: "spring", stiffness: 500, damping: 25 }}
                  className="w-full mt-6 py-4 rounded-2xl bg-gradient-to-r from-pink-500 via-pink-600 to-pink-500 hover:from-pink-600 hover:via-pink-700 hover:to-pink-600 text-white font-bold text-lg shadow-xl hover:shadow-[0_0_40px_rgba(255,20,147,0.7)] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Swap
                </motion.button>
              </>
            ) : (
              <>
                {/* Add Liquidity UI */}
                {/* Add/Remove Toggle Switch */}
                <div className="mb-4 flex items-center justify-center gap-2 p-1 bg-teal-900/50 rounded-xl border border-cyan-500/30">
                  <button
                    onClick={() => setLiquidityMode('add')}
                    className={`flex-1 px-4 py-2 rounded-lg font-semibold text-sm transition-all ${
                      liquidityMode === 'add'
                        ? 'bg-green-500/80 text-white shadow-lg'
                        : 'text-cyan-300 hover:bg-teal-800/50'
                    }`}
                  >
                    Add Liquidity
                  </button>
                  <button
                    onClick={() => setLiquidityMode('remove')}
                    className={`flex-1 px-4 py-2 rounded-lg font-semibold text-sm transition-all ${
                      liquidityMode === 'remove'
                        ? 'bg-red-500/80 text-white shadow-lg'
                        : 'text-cyan-300 hover:bg-teal-800/50'
                    }`}
                  >
                    Remove Liquidity
                  </button>
                </div>

                {/* Conditional UI based on liquidityMode */}
                {liquidityMode === 'add' ? (
                  <>
                    {/* Token A Input */}
                    <TokenInput
                  label="Token A"
                  selectedToken={fromToken}
                  amount={fromAmount}
                  onAmountChange={handleFromAmountChange}
                  onTokenClick={() => setIsFromTokenModalOpen(true)}
                />

                {/* Plus Icon */}
                <div className="flex justify-center -my-4 relative z-20">
                  <div className="p-3 rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 border-4 border-teal-900/50 shadow-lg">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" />
                    </svg>
                  </div>
                </div>

                {/* Token B Input */}
                <TokenInput
                  label="Token B"
                  selectedToken={toToken}
                  amount={toAmount}
                  onAmountChange={handleToAmountChange}
                  onTokenClick={() => setIsToTokenModalOpen(true)}
                />

                {/* Pool Share Info */}
                <div className="mt-4 p-4 rounded-xl bg-green-500/10 border border-green-500/30">
                  <div className="text-xs space-y-2">
                    <div className="flex justify-between text-green-300">
                      <span>LP tokens to receive:</span>
                      <span className="font-medium">
                        {fromAmount && toAmount
                          ? ((parseFloat(fromAmount) / poolReserveX) * 1000000).toFixed(6)
                          : '0.00'}
                      </span>
                    </div>
                    <div className="flex justify-between text-green-300/60 text-[10px]">
                      <span>Initial LP (√(x·y)):</span>
                      <span className="font-medium">
                        {fromAmount && toAmount
                          ? Math.sqrt(parseFloat(fromAmount) * parseFloat(toAmount)).toFixed(6)
                          : '0.00'}
                      </span>
                    </div>
                    <div className="flex justify-between text-green-300/80">
                      <span>{fromToken.symbol} deposited:</span>
                      <span className="font-medium">{fromAmount || '0.00'}</span>
                    </div>
                    <div className="flex justify-between text-green-300/80">
                      <span>{toToken.symbol} deposited:</span>
                      <span className="font-medium">{toAmount || '0.00'}</span>
                    </div>
                  </div>
                </div>

                    {/* Add Liquidity Button */}
                    <motion.button
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      transition={{ type: "spring", stiffness: 500, damping: 25 }}
                      className="w-full mt-6 py-4 rounded-2xl bg-gradient-to-r from-green-500 via-emerald-600 to-green-500 hover:from-green-600 hover:via-emerald-700 hover:to-green-600 text-white font-bold text-lg shadow-xl hover:shadow-[0_0_40px_rgba(34,197,94,0.7)] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Add Liquidity
                    </motion.button>
                  </>
                ) : (
                  <>
                    {/* Remove Liquidity UI */}
                    {/* LP Token Balance */}
                    <div className="mb-4 p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/30">
                      <div className="text-xs text-cyan-300/80">Your LP Tokens</div>
                      <div className="text-2xl font-bold text-white">1,234.56</div>
                    </div>

                    {/* Percentage Slider */}
                    <div className="mb-4">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-cyan-300 text-sm">Amount to remove</span>
                        <span className="text-white font-bold">{removePercentage}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="1"
                        value={removePercentage}
                        onChange={(e) => handleRemovePercentageChange(Number(e.target.value))}
                        className="w-full accent-red-500"
                      />
                      {/* Quick percentage buttons */}
                      <div className="flex gap-2 mt-2">
                        {[25, 50, 75, 100].map((pct) => (
                          <button
                            key={pct}
                            onClick={() => handleRemovePercentageChange(pct)}
                            className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-teal-800/50 hover:bg-teal-700/60 text-cyan-300 border border-cyan-500/30"
                          >
                            {pct}%
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* You will receive */}
                    <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30">
                      <div className="text-xs text-red-300 mb-2">You will receive:</div>
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <div className="w-5 h-5 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center text-white text-[10px] font-bold">
                              {fromToken.symbol[0]}
                            </div>
                            <span className="text-red-300/90">{fromToken.symbol}</span>
                          </div>
                          <span className="text-white font-medium">{fromAmount || '0.00'}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <div className="w-5 h-5 rounded-full bg-gradient-to-br from-teal-400 to-green-500 flex items-center justify-center text-white text-[10px] font-bold">
                              {toToken.symbol[0]}
                            </div>
                            <span className="text-red-300/90">{toToken.symbol}</span>
                          </div>
                          <span className="text-white font-medium">{toAmount || '0.00'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Remove Liquidity Button */}
                    <motion.button
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      transition={{ type: "spring", stiffness: 500, damping: 25 }}
                      className="w-full mt-6 py-4 rounded-2xl bg-gradient-to-r from-red-500 via-red-600 to-red-500 hover:from-red-600 hover:via-red-700 hover:to-red-600 text-white font-bold text-lg shadow-xl hover:shadow-[0_0_40px_rgba(239,68,68,0.7)] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Remove Liquidity
                    </motion.button>
                  </>
                )}
              </>
            )}

            {/* Transaction Details */}
            <div className="mt-4 pt-4 border-t border-cyan-500/20">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-cyan-300/80">Exchange Rate</span>
                  <span className="text-white font-medium">
                    1 {fromToken.symbol} ≈ {exchangeRate.toFixed(2)} {toToken.symbol}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-cyan-300/80">Slippage Tolerance</span>
                  <span className="text-white font-medium">{slippage}%</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-cyan-300/80">Estimated Fee</span>
                  <span className="text-white font-medium">0.001 SOL</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Info Text */}
          <p className="text-center text-cyan-300/60 text-sm mt-6 drop-shadow">
            Powered by Constant Product AMM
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
        slippage={slippage}
        setSlippage={setSlippage}
      />
    </div>
  )
}
