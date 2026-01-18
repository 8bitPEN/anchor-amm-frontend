import { createFlow } from '@pipeit/core'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useKitTransactionSigner, useSolanaClient, useCluster } from '@solana/connector/react'
import { getInitializePoolInstructionAsync } from '@project/amm'
import { address, type Address } from '@solana/kit'
import { toastTx } from '@/components/toast-tx'
import { toastError } from '@/components/toast-error'
import { parseSolanaError } from '@/lib/parse-solana-error'

interface CreatePoolInput {
  tokenAMint: string
  tokenBMint: string
}

export function useCreatePool() {
  const { client } = useSolanaClient()
  const { signer } = useKitTransactionSigner()
  const { cluster } = useCluster()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ tokenAMint, tokenBMint }: CreatePoolInput) => {
      if (!signer || !client) {
        throw new Error('Wallet not connected')
      }

      const result = await createFlow({
        rpc: client.rpc,
        rpcSubscriptions: client.rpcSubscriptions,
        signer
      })
        .step('initialize-pool', async (ctx) => {
          return await getInitializePoolInstructionAsync({
            signer: ctx.signer,
            tokenAMint: address(tokenAMint) as Address,
            tokenBMint: address(tokenBMint) as Address,
          })
        })
        .execute()

      const signature = result.get('initialize-pool')?.signature
      return signature
    },
    onSuccess: async (signature) => {
      if (signature) {
        toastTx(signature)
      }
      // Invalidate and force immediate refetch for UI update
      await queryClient.invalidateQueries({ queryKey: ['pools', { cluster: cluster?.id }] })
      await queryClient.refetchQueries({ queryKey: ['pools', { cluster: cluster?.id }] })
      await queryClient.invalidateQueries({ queryKey: ['token-accounts'] })
      // Invalidate LP supply for any cached values
      await queryClient.invalidateQueries({ queryKey: ['lp-supply'] })
    },
    onError: (error, variables) => {
      const parsed = parseSolanaError(error)
      toastError(parsed, {
        cluster: cluster?.id?.replace('solana:', '') ?? 'unknown',
        inputs: {
          'Token A': variables.tokenAMint,
          'Token B': variables.tokenBMint,
        },
        logs: parsed.logs,
        rawError: error instanceof Error ? error.stack ?? error.message : String(error),
      })
    }
  })
}
