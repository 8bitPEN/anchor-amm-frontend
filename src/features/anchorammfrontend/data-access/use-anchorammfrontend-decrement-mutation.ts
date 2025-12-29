import { AnchorammfrontendAccount, getDecrementInstruction } from '@project/anchor'
import { useMutation } from '@tanstack/react-query'
import { UiWalletAccount, useWalletUiSigner } from '@wallet-ui/react'
import { useWalletUiSignAndSend } from '@wallet-ui/react-gill'
import { toastTx } from '@/components/toast-tx'
import { useAnchorammfrontendAccountsInvalidate } from './use-anchorammfrontend-accounts-invalidate'

export function useAnchorammfrontendDecrementMutation({
  account,
  anchorammfrontend,
}: {
  account: UiWalletAccount
  anchorammfrontend: AnchorammfrontendAccount
}) {
  const invalidateAccounts = useAnchorammfrontendAccountsInvalidate()
  const signer = useWalletUiSigner({ account })
  const signAndSend = useWalletUiSignAndSend()

  return useMutation({
    mutationFn: async () => await signAndSend(getDecrementInstruction({ anchorammfrontend: anchorammfrontend.address }), signer),
    onSuccess: async (tx) => {
      toastTx(tx)
      await invalidateAccounts()
    },
  })
}
