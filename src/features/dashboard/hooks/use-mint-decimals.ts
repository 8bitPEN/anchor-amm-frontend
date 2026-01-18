import { useQuery } from '@tanstack/react-query'
import { useSolanaClient } from '@solana/connector/react'
import { address } from '@solana/kit'

export interface MintInfo {
  decimals: number
  supply: bigint
}

async function fetchMintInfo(
  rpc: ReturnType<typeof useSolanaClient>['client'],
  mintAddress: string
): Promise<MintInfo | null> {
  if (!rpc) return null

  try {
    const response = await rpc.rpc.getAccountInfo(
      address(mintAddress),
      { encoding: 'jsonParsed' }
    ).send()

    if (response.value && 'parsed' in response.value.data) {
      const info = (response.value.data as { parsed: { info: { decimals: number; supply: string } } }).parsed.info
      return {
        decimals: info.decimals,
        supply: BigInt(info.supply),
      }
    }
    return null
  } catch (e) {
    console.warn('Error fetching mint info:', e)
    return null
  }
}

/**
 * Hook to fetch decimals for a single mint address
 */
export function useMintDecimals(mintAddress: string | null) {
  const { client } = useSolanaClient()

  return useQuery({
    queryKey: ['mint-decimals', mintAddress],
    queryFn: async () => {
      if (!client || !mintAddress) return null
      return fetchMintInfo(client, mintAddress)
    },
    enabled: !!client && !!mintAddress,
    staleTime: 5 * 60 * 1000, // 5 minutes - decimals don't change
    gcTime: 30 * 60 * 1000, // 30 minutes cache
  })
}

/**
 * Hook for fetching decimals for both pool tokens at once
 */
export function usePoolMintDecimals(
  tokenAMint: string | null,
  tokenBMint: string | null
) {
  const { client } = useSolanaClient()

  return useQuery({
    queryKey: ['pool-mint-decimals', tokenAMint, tokenBMint],
    queryFn: async () => {
      if (!client || !tokenAMint || !tokenBMint) {
        return { tokenADecimals: 9, tokenBDecimals: 9 } // default
      }

      const [mintAInfo, mintBInfo] = await Promise.all([
        fetchMintInfo(client, tokenAMint),
        fetchMintInfo(client, tokenBMint),
      ])

      return {
        tokenADecimals: mintAInfo?.decimals ?? 9,
        tokenBDecimals: mintBInfo?.decimals ?? 9,
      }
    },
    enabled: !!client && !!tokenAMint && !!tokenBMint,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  })
}

/**
 * Hook for batch fetching decimals for multiple mint addresses
 * Useful for displaying reserves in pool list
 */
export function useMintDecimalsMap(mintAddresses: string[]) {
  const { client } = useSolanaClient()

  return useQuery({
    queryKey: ['mint-decimals-batch', mintAddresses.sort().join(',')],
    queryFn: async () => {
      if (!client || mintAddresses.length === 0) return {}

      const results: Record<string, number> = {}

      // Fetch all mints in parallel
      const infos = await Promise.all(
        mintAddresses.map(mint => fetchMintInfo(client, mint))
      )

      mintAddresses.forEach((mint, idx) => {
        results[mint] = infos[idx]?.decimals ?? 9
      })

      return results
    },
    enabled: !!client && mintAddresses.length > 0,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  })
}
