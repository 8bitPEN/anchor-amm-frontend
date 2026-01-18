import { useCluster } from '@solana/connector/react'
import { ArrowUpRightFromSquare } from 'lucide-react'

type ExplorerLinkType = 'address' | 'tx' | 'block'

interface AppExplorerLinkProps {
  className?: string
  label: string
  path: string
  type?: ExplorerLinkType
}

function getExplorerUrl(cluster: string | undefined): string {
  // Map cluster IDs to explorer URLs
  switch (cluster) {
    case 'solana:mainnet':
      return 'https://explorer.solana.com'
    case 'solana:devnet':
      return 'https://explorer.solana.com?cluster=devnet'
    case 'solana:testnet':
      return 'https://explorer.solana.com?cluster=testnet'
    case 'solana:localnet':
      return 'https://explorer.solana.com?cluster=custom&customUrl=http://localhost:8899'
    default:
      return 'https://explorer.solana.com?cluster=devnet'
  }
}

function getExplorerPath(type: ExplorerLinkType, path: string): string {
  switch (type) {
    case 'address':
      return `/address/${path}`
    case 'tx':
      return `/tx/${path}`
    case 'block':
      return `/block/${path}`
    default:
      return `/${path}`
  }
}

export function AppExplorerLink({
  className,
  label = '',
  path,
  type = 'tx',
}: AppExplorerLinkProps) {
  const { cluster } = useCluster()
  const baseUrl = getExplorerUrl(cluster?.id)
  const explorerPath = getExplorerPath(type, path)

  // Handle URL construction - if baseUrl has query params, use & for path
  const separator = baseUrl.includes('?') ? '&' : ''
  const href = `${baseUrl}${explorerPath}${separator ? separator + baseUrl.split('?')[1] : ''}`

  // Actually, let's simplify - Solana Explorer uses path-based routing
  const simpleHref = baseUrl.includes('?')
    ? `${baseUrl.split('?')[0]}${explorerPath}?${baseUrl.split('?')[1]}`
    : `${baseUrl}${explorerPath}`

  return (
    <a
      href={simpleHref}
      target="_blank"
      rel="noopener noreferrer"
      className={className ? className : `link font-mono inline-flex gap-1`}
    >
      {label}
      <ArrowUpRightFromSquare size={12} />
    </a>
  )
}
