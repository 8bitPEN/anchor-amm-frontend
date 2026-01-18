import { createFlow } from '@pipeit/core'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useKitTransactionSigner, useSolanaClient, useCluster } from '@solana/connector/react'
import { getInitializePoolInstructionAsync } from '@project/amm'
import { address, type Address } from '@solana/kit'
import { toast } from 'sonner'
import { toastTx } from '@/components/toast-tx'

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
      await queryClient.invalidateQueries({ queryKey: ['anchorammfrontend', 'accounts', { cluster: cluster?.id }] })
    },
    onError: (error) => {
      console.error('Failed to create pool:', error)
      toast.error(`Failed to create pool: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  })
}
