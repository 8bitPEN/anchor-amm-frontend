import { useSolana } from '@/components/solana/use-solana'
import { useQuery } from '@tanstack/react-query'
import { getAnchorammfrontendProgramAccounts } from '@project/anchor'
import { useAnchorammfrontendAccountsQueryKey } from './use-anchorammfrontend-accounts-query-key'

export function useAnchorammfrontendAccountsQuery() {
  const { client } = useSolana()

  return useQuery({
    queryKey: useAnchorammfrontendAccountsQueryKey(),
    queryFn: async () => await getAnchorammfrontendProgramAccounts(client.rpc),
  })
}
