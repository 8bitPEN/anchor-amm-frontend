import { useQuery } from '@tanstack/react-query'
import { useSolanaClient, useCluster } from '@solana/connector/react'
import {
  getLiquidityPoolDecoder,
  getLiquidityPoolSize,
  type LiquidityPool,
  LIQUIDITY_POOL_DISCRIMINATOR,
} from '@project/amm'
import { ANCHOR_AMM_PROGRAM_ADDRESS } from '@project/amm'
import { getBase58Decoder } from '@solana/kit'

export interface PoolWithAddress {
  address: string
  data: LiquidityPool
}

export function usePools() {
  const { client } = useSolanaClient()
  const { cluster } = useCluster()

  return useQuery({
    queryKey: ['pools', { cluster: cluster?.id }],
    queryFn: async (): Promise<PoolWithAddress[]> => {
      if (!client) return []

      // Get discriminator as base58 for memcmp filter
      const base58Decoder = getBase58Decoder()
      const discriminatorBase58 = base58Decoder.decode(LIQUIDITY_POOL_DISCRIMINATOR)

      // Get all accounts owned by AMM program with LiquidityPool discriminator
      const response = await client.rpc.getProgramAccounts(
        ANCHOR_AMM_PROGRAM_ADDRESS,
        {
          filters: [
            { dataSize: BigInt(getLiquidityPoolSize()) },
            { memcmp: { offset: BigInt(0), bytes: discriminatorBase58 as `${string}`, encoding: 'base58' } }
          ],
          encoding: 'base64'
        }
      ).send()

      const decoder = getLiquidityPoolDecoder()
      // Handle both response structures: direct array or { value: array }
      const accounts = Array.isArray(response) ? response : (response as any).value

      if (!accounts || accounts.length === 0) {
        return []
      }

      return accounts.map(({ pubkey, account }: { pubkey: string; account: { data: [string, string] } }) => {
        // Decode base64 data
        const data = Buffer.from(account.data[0], 'base64')
        return {
          address: pubkey,
          data: decoder.decode(new Uint8Array(data))
        }
      })
    },
    enabled: !!client,
    staleTime: 30_000, // 30 seconds
    refetchOnWindowFocus: false,
  })
}
