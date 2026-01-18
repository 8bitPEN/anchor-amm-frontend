import { toast } from 'sonner'
import { Copy, Check } from 'lucide-react'
import { useState } from 'react'
import type { ParsedError } from '@/lib/parse-solana-error'

export interface ErrorToastContext {
  cluster?: string
  inputs?: Record<string, string>
  logs?: string[]
  rawError?: string
}

function truncateAddress(address: string, chars = 4): string {
  if (address.length <= chars * 2 + 3) return address
  return `${address.slice(0, chars)}...${address.slice(-chars)}`
}

function ErrorToastContent({
  parsed,
  context,
}: {
  parsed: ParsedError
  context?: ErrorToastContext
}) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    const details = [
      `Error: ${parsed.title}`,
      `Message: ${parsed.message}`,
      parsed.code !== undefined ? `Code: ${parsed.code}` : null,
      `Type: ${parsed.type}`,
      context?.cluster ? `Network: ${context.cluster}` : null,
      context?.inputs
        ? Object.entries(context.inputs)
            .map(([k, v]) => `${k}: ${v}`)
            .join('\n')
        : null,
      context?.logs?.length ? `\nProgram Logs:\n${context.logs.join('\n')}` : null,
      context?.rawError ? `\nRaw Error:\n${context.rawError}` : null,
    ]
      .filter(Boolean)
      .join('\n')

    await navigator.clipboard.writeText(details)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="flex flex-col gap-2 text-sm">
      {/* Message */}
      <p className="text-muted-foreground">{parsed.message}</p>

      {/* Badges row */}
      <div className="flex flex-wrap gap-1.5">
        {context?.cluster && (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono bg-blue-500/20 text-blue-400 border border-blue-500/30">
            {context.cluster}
          </span>
        )}
        {parsed.code !== undefined && (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono bg-red-500/20 text-red-400 border border-red-500/30">
            code: {parsed.code}
          </span>
        )}
        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono bg-zinc-500/20 text-zinc-400 border border-zinc-500/30">
          {parsed.type}
        </span>
      </div>

      {/* Inputs */}
      {context?.inputs && Object.keys(context.inputs).length > 0 && (
        <div className="flex flex-col gap-0.5 text-[11px] font-mono text-muted-foreground/70">
          {Object.entries(context.inputs).map(([key, value]) => (
            <div key={key} className="flex gap-1">
              <span className="text-muted-foreground/50">{key}:</span>
              <span>{truncateAddress(value)}</span>
            </div>
          ))}
        </div>
      )}

      {/* Program Logs */}
      {context?.logs && context.logs.length > 0 && (
        <details className="mt-1">
          <summary className="text-[11px] cursor-pointer text-muted-foreground/60 hover:text-muted-foreground transition-colors">
            View program logs ({context.logs.length} lines)
          </summary>
          <pre className="mt-1 text-[10px] font-mono bg-black/20 p-2 rounded overflow-x-auto max-h-32 text-muted-foreground/70">
            {context.logs.join('\n')}
          </pre>
        </details>
      )}

      {/* Copy button */}
      <button
        onClick={handleCopy}
        className="flex items-center gap-1 text-[11px] text-muted-foreground/60 hover:text-muted-foreground transition-colors self-start mt-1"
      >
        {copied ? (
          <>
            <Check className="w-3 h-3" />
            <span>Copied!</span>
          </>
        ) : (
          <>
            <Copy className="w-3 h-3" />
            <span>Copy details</span>
          </>
        )}
      </button>
    </div>
  )
}

export function toastError(parsed: ParsedError, context?: ErrorToastContext) {
  toast.error(parsed.title, {
    description: <ErrorToastContent parsed={parsed} context={context} />,
    duration: 10000,
  })
}
