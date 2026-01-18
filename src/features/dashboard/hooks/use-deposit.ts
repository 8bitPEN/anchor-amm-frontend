import { createFlow } from '@pipeit/core'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useKitTransactionSigner, useSolanaClient, useCluster } from '@solana/connector/react'
import { getDepositInstructionAsync } from '@project/amm'
import { address, type Address } from '@solana/kit'
import { toastTx } from '@/components/toast-tx'
import { toastError } from '@/components/toast-error'
import { parseSolanaError } from '@/lib/parse-solana-error'

export interface DepositInput {
  tokenAMint: string
  tokenBMint: string
  tokenAAmountDesired: bigint
  tokenBAmountDesired: bigint
  tokenAAmountMin: bigint
  tokenBAmountMin: bigint
  expiration: bigint
}

export function useDeposit() {
  const { client } = useSolanaClient()
  const { signer } = useKitTransactionSigner()
  const { cluster } = useCluster()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: DepositInput) => {
      if (!signer || !client) {
        throw new Error('Wallet not connected')
      }

      const result = await createFlow({
        rpc: client.rpc,
        rpcSubscriptions: client.rpcSubscriptions,
        signer
      })
        .step('deposit', async (ctx) => {
          return await getDepositInstructionAsync({
            signer: ctx.signer,
            tokenAMint: address(input.tokenAMint) as Address,
            tokenBMint: address(input.tokenBMint) as Address,
            tokenAAmountDesired: input.tokenAAmountDesired,
            tokenBAmountDesired: input.tokenBAmountDesired,
            tokenAAmountMin: input.tokenAAmountMin,
            tokenBAmountMin: input.tokenBAmountMin,
            expiration: input.expiration,
          })
        })
        .execute()

      const signature = result.get('deposit')?.signature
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
      await queryClient.refetchQueries({ queryKey: ['token-accounts'] })
      // Invalidate LP supply so withdraw tab shows fresh data
      await queryClient.invalidateQueries({ queryKey: ['lp-supply'] })
    },
    onError: (error, variables) => {
      const parsed = parseSolanaError(error)
      toastError(parsed, {
        cluster: cluster?.id?.replace('solana:', '') ?? 'unknown',
        inputs: {
          'Token A': variables.tokenAMint,
          'Token B': variables.tokenBMint,
          'Amount A': variables.tokenAAmountDesired.toString(),
          'Amount B': variables.tokenBAmountDesired.toString(),
        },
        logs: parsed.logs,
        rawError: error instanceof Error ? error.stack ?? error.message : String(error),
      })
    }
  })
}
