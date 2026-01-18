import { createFlow } from '@pipeit/core'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useKitTransactionSigner, useSolanaClient, useCluster } from '@solana/connector/react'
import { getWithdrawInstructionAsync } from '@project/amm'
import { address, type Address } from '@solana/kit'
import { toastTx } from '@/components/toast-tx'
import { toastError } from '@/components/toast-error'
import { parseSolanaError } from '@/lib/parse-solana-error'

export interface WithdrawInput {
  tokenAMint: string
  tokenBMint: string
  lpAmountToBurn: bigint
  amountAMin: bigint
  amountBMin: bigint
  expiration: bigint
}

export function useWithdraw() {
  const { client } = useSolanaClient()
  const { signer } = useKitTransactionSigner()
  const { cluster } = useCluster()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: WithdrawInput) => {
      if (!signer || !client) {
        throw new Error('Wallet not connected')
      }

      const result = await createFlow({
        rpc: client.rpc,
        rpcSubscriptions: client.rpcSubscriptions,
        signer
      })
        .step('withdraw', async (ctx) => {
          return await getWithdrawInstructionAsync({
            signer: ctx.signer,
            tokenAMint: address(input.tokenAMint) as Address,
            tokenBMint: address(input.tokenBMint) as Address,
            lpAmountToBurn: input.lpAmountToBurn,
            amountAMin: input.amountAMin,
            amountBMin: input.amountBMin,
            expiration: input.expiration,
          })
        })
        .execute()

      return result.get('withdraw')?.signature
    },
    onSuccess: async (signature) => {
      if (signature) {
        toastTx(signature)
      }
      await queryClient.invalidateQueries({ queryKey: ['pools', { cluster: cluster?.id }] })
      await queryClient.refetchQueries({ queryKey: ['pools', { cluster: cluster?.id }] })
      await queryClient.invalidateQueries({ queryKey: ['token-accounts'] })
      await queryClient.refetchQueries({ queryKey: ['token-accounts'] })
      // Invalidate LP supply so balances are fresh
      await queryClient.invalidateQueries({ queryKey: ['lp-supply'] })
    },
    onError: (error, variables) => {
      const parsed = parseSolanaError(error)
      toastError(parsed, {
        cluster: cluster?.id?.replace('solana:', '') ?? 'unknown',
        inputs: {
          'Token A': variables.tokenAMint,
          'Token B': variables.tokenBMint,
          'LP Amount': variables.lpAmountToBurn.toString(),
        },
        logs: parsed.logs,
        rawError: error instanceof Error ? error.stack ?? error.message : String(error),
      })
    }
  })
}
