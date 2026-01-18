import { useQuery } from '@tanstack/react-query'
import { useSolanaClient, useKitTransactionSigner } from '@solana/connector/react'
import { address, type Address } from '@solana/kit'

// Token Program and Token-2022 addresses
const TOKEN_PROGRAM_ADDRESS = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA' as Address
const TOKEN_2022_PROGRAM_ADDRESS = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb' as Address

export interface TokenAccount {
  mint: string
  balance: bigint
  decimals: number
  uiBalance: number
  tokenProgram: 'spl-token' | 'token-2022'
}

export interface TokenAccountsResult {
  accounts: TokenAccount[]
  isLoading: boolean
  error: Error | null
  refetch: () => void
}

async function fetchTokenAccounts(
  rpc: ReturnType<typeof useSolanaClient>['client'],
  ownerAddress: string
): Promise<TokenAccount[]> {
  if (!rpc) return []

  const owner = address(ownerAddress)
  const accounts: TokenAccount[] = []

  // Fetch SPL Token accounts
  try {
    const splAccounts = await rpc.rpc.getTokenAccountsByOwner(
      owner,
      { programId: TOKEN_PROGRAM_ADDRESS },
      { encoding: 'jsonParsed' }
    ).send()

    for (const account of splAccounts.value) {
      const parsed = account.account.data
      if (parsed && 'parsed' in parsed) {
        const info = parsed.parsed.info
        accounts.push({
          mint: info.mint,
          balance: BigInt(info.tokenAmount.amount),
          decimals: info.tokenAmount.decimals,
          uiBalance: parseFloat(info.tokenAmount.uiAmountString || '0'),
          tokenProgram: 'spl-token',
        })
      }
    }
  } catch (e) {
    console.warn('Error fetching SPL token accounts:', e)
  }

  // Fetch Token-2022 accounts
  try {
    const token2022Accounts = await rpc.rpc.getTokenAccountsByOwner(
      owner,
      { programId: TOKEN_2022_PROGRAM_ADDRESS },
      { encoding: 'jsonParsed' }
    ).send()

    for (const account of token2022Accounts.value) {
      const parsed = account.account.data
      if (parsed && 'parsed' in parsed) {
        const info = parsed.parsed.info
        accounts.push({
          mint: info.mint,
          balance: BigInt(info.tokenAmount.amount),
          decimals: info.tokenAmount.decimals,
          uiBalance: parseFloat(info.tokenAmount.uiAmountString || '0'),
          tokenProgram: 'token-2022',
        })
      }
    }
  } catch (e) {
    console.warn('Error fetching Token-2022 accounts:', e)
  }

  // Filter out zero balance accounts and sort by balance
  return accounts
    .filter(a => a.balance > 0n)
    .sort((a, b) => (b.uiBalance - a.uiBalance))
}

export function useTokenAccounts(): TokenAccountsResult {
  const { client } = useSolanaClient()
  const { signer } = useKitTransactionSigner()

  const query = useQuery({
    queryKey: ['token-accounts', signer?.address],
    queryFn: async () => {
      if (!client || !signer?.address) {
        return []
      }
      return fetchTokenAccounts(client, signer.address)
    },
    enabled: !!client && !!signer?.address,
    staleTime: 30_000, // 30 seconds
    refetchInterval: 60_000, // 1 minute
  })

  return {
    accounts: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  }
}

// Helper hook to get a specific token balance
export function useTokenBalance(mint: string) {
  const { accounts, isLoading } = useTokenAccounts()
  const account = accounts.find(a => a.mint === mint)

  return {
    balance: account?.balance ?? 0n,
    uiBalance: account?.uiBalance ?? 0,
    decimals: account?.decimals ?? 0,
    hasBalance: (account?.balance ?? 0n) > 0n,
    isLoading,
  }
}
