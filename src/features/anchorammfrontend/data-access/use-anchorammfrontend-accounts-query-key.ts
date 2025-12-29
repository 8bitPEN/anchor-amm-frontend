import { useSolana } from '@/components/solana/use-solana'

export function useAnchorammfrontendAccountsQueryKey() {
  const { cluster } = useSolana()

  return ['anchorammfrontend', 'accounts', { cluster }]
}
