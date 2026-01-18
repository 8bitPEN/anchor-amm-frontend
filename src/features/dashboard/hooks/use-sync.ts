import { createFlow } from '@pipeit/core'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useKitTransactionSigner, useSolanaClient, useCluster } from '@solana/connector/react'
import { getSyncInstructionAsync } from '@project/amm'
import { address, type Address } from '@solana/kit'
import { toastTx } from '@/components/toast-tx'
import { toastError } from '@/components/toast-error'
import { parseSolanaError } from '@/lib/parse-solana-error'

export interface SyncInput {
  tokenAMint: string
  tokenBMint: string
}

export function useSync() {
  const { client } = useSolanaClient()
  const { signer } = useKitTransactionSigner()
  const { cluster } = useCluster()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: SyncInput) => {
      if (!signer || !client) {
        throw new Error('Wallet not connected')
      }

      const result = await createFlow({
        rpc: client.rpc,
        rpcSubscriptions: client.rpcSubscriptions,
        signer
      })
        .step('sync', async () => {
          return await getSyncInstructionAsync({
            tokenAMint: address(input.tokenAMint) as Address,
            tokenBMint: address(input.tokenBMint) as Address,
          })
        })
        .execute()

      return result.get('sync')?.signature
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
          'Token A Mint': variables.tokenAMint,
          'Token B Mint': variables.tokenBMint,
        },
        logs: parsed.logs,
        rawError: error instanceof Error ? error.stack ?? error.message : String(error),
      })
    }
  })
}
