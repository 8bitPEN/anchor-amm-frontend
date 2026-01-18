import { toast } from 'sonner'
import { AppExplorerLink } from '@/components/app-explorer-link'
import { Copy, Check, ExternalLink } from 'lucide-react'
import { useState } from 'react'

function TxToastContent({ signature }: { signature: string }) {
  const [copied, setCopied] = useState(false)
  const truncated = `${signature.slice(0, 8)}...${signature.slice(-8)}`

  const handleCopy = async () => {
    await navigator.clipboard.writeText(signature)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="flex flex-col gap-3 font-mono-cyber">
      {/* Signature row */}
      <div className="flex items-center gap-2">
        <span className="text-[rgb(var(--neon-green))]/60 text-[10px] tracking-widest">SIG:</span>
        <code className="text-[rgb(var(--neon-green))] text-sm font-bold tracking-wide">{truncated}</code>
        <button
          onClick={handleCopy}
          className="p-1 hover:bg-[rgb(var(--neon-green))]/10 rounded transition-colors"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-[rgb(var(--neon-green))]" />
          ) : (
            <Copy className="w-3.5 h-3.5 text-[rgb(var(--neon-green))]/60 hover:text-[rgb(var(--neon-green))]" />
          )}
        </button>
      </div>

      {/* Status badge */}
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-[rgb(var(--neon-green))]/10 border border-[rgb(var(--neon-green))]/30 text-[rgb(var(--neon-green))] text-[10px] tracking-widest">
          <span className="w-1.5 h-1.5 rounded-full bg-[rgb(var(--neon-green))] animate-pulse" />
          CONFIRMED
        </span>
      </div>

      {/* Explorer link */}
      <div className="flex items-center gap-2 text-[rgb(var(--neon-cyan))]/80 hover:text-[rgb(var(--neon-cyan))] transition-colors">
        <ExternalLink className="w-3.5 h-3.5" />
        <AppExplorerLink
          path={signature}
          type="tx"
          label="[VIEW_ON_EXPLORER]"
          className="text-xs tracking-wider hover:underline underline-offset-2"
        />
      </div>
    </div>
  )
}

export function toastTx(signature?: string, title = 'TX_CONFIRMED') {
  if (!signature) return

  toast.success(title, {
    description: <TxToastContent signature={signature} />,
    duration: 8000,
    className: 'cyber-toast',
  })
}
