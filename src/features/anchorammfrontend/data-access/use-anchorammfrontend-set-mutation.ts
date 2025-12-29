import { AnchorammfrontendAccount, getSetInstruction } from '@project/anchor'
import { useMutation } from '@tanstack/react-query'
import { UiWalletAccount, useWalletUiSigner } from '@wallet-ui/react'
import { useWalletUiSignAndSend } from '@wallet-ui/react-gill'
import { toastTx } from '@/components/toast-tx'
import { useAnchorammfrontendAccountsInvalidate } from './use-anchorammfrontend-accounts-invalidate'

export function useAnchorammfrontendSetMutation({ account, anchorammfrontend }: { account: UiWalletAccount; anchorammfrontend: AnchorammfrontendAccount }) {
  const invalidateAccounts = useAnchorammfrontendAccountsInvalidate()
  const signAndSend = useWalletUiSignAndSend()
  const signer = useWalletUiSigner({ account })

  return useMutation({
    mutationFn: async (value: number) =>
      await signAndSend(
        getSetInstruction({
          anchorammfrontend: anchorammfrontend.address,
          value,
        }),
        signer,
      ),
    onSuccess: async (tx) => {
      toastTx(tx)
      await invalidateAccounts()
    },
  })
}
