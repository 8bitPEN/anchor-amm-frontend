import { useQueryClient } from '@tanstack/react-query'
import { useAnchorammfrontendAccountsQueryKey } from './use-anchorammfrontend-accounts-query-key'

export function useAnchorammfrontendAccountsInvalidate() {
  const queryClient = useQueryClient()
  const queryKey = useAnchorammfrontendAccountsQueryKey()

  return () => queryClient.invalidateQueries({ queryKey })
}
