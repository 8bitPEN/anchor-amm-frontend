import { createFlow } from '@pipeit/core'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useKitTransactionSigner, useSolanaClient, useCluster } from '@solana/connector/react'
import { getSwapInstructionAsync } from '@project/amm'
import { address, type Address } from '@solana/kit'
import { toastTx } from '@/components/toast-tx'
import { toastError } from '@/components/toast-error'
import { parseSolanaError } from '@/lib/parse-solana-error'

export interface SwapInput {
  token0Mint: string      // Input token mint
  token1Mint: string      // Output token mint
  lpTokenMint: string     // LP token mint (required by instruction)
  token0Amount: bigint    // Amount to swap in
  token1MinAmount: bigint // Minimum output (slippage protection)
  expiration: bigint
}

export function useSwap() {
  const { client } = useSolanaClient()
  const { signer } = useKitTransactionSigner()
  const { cluster } = useCluster()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: SwapInput) => {
      if (!signer || !client) {
        throw new Error('Wallet not connected')
      }

      const result = await createFlow({
        rpc: client.rpc,
        rpcSubscriptions: client.rpcSubscriptions,
        signer
      })
        .step('swap', async (ctx) => {
          return await getSwapInstructionAsync({
            signer: ctx.signer,
            token0Mint: address(input.token0Mint) as Address,
            token1Mint: address(input.token1Mint) as Address,
            lpTokenMint: address(input.lpTokenMint) as Address,
            token0Amount: input.token0Amount,
            token1MinAmount: input.token1MinAmount,
            expiration: input.expiration,
          })
        })
        .execute()

      return result.get('swap')?.signature
    },
    onSuccess: async (signature) => {
      if (signature) {
        toastTx(signature)
      }
      await queryClient.invalidateQueries({ queryKey: ['pools', { cluster: cluster?.id }] })
      await queryClient.refetchQueries({ queryKey: ['pools', { cluster: cluster?.id }] })
      await queryClient.invalidateQueries({ queryKey: ['token-accounts'] })
      await queryClient.refetchQueries({ queryKey: ['token-accounts'] })
    },
    onError: (error, variables) => {
      const parsed = parseSolanaError(error)
      toastError(parsed, {
        cluster: cluster?.id?.replace('solana:', '') ?? 'unknown',
        inputs: {
          'Input Token': variables.token0Mint,
          'Output Token': variables.token1Mint,
          'Amount In': variables.token0Amount.toString(),
        },
        logs: parsed.logs,
        rawError: error instanceof Error ? error.stack ?? error.message : String(error),
      })
    }
  })
}
