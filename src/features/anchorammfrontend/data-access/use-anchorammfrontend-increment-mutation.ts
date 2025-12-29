import { AnchorammfrontendAccount, getIncrementInstruction } from '@project/anchor'
import { UiWalletAccount, useWalletUiSigner } from '@wallet-ui/react'
import { useWalletUiSignAndSend } from '@wallet-ui/react-gill'
import { useMutation } from '@tanstack/react-query'
import { toastTx } from '@/components/toast-tx'
import { useAnchorammfrontendAccountsInvalidate } from './use-anchorammfrontend-accounts-invalidate'

export function useAnchorammfrontendIncrementMutation({
  account,
  anchorammfrontend,
}: {
  account: UiWalletAccount
  anchorammfrontend: AnchorammfrontendAccount
}) {
  const invalidateAccounts = useAnchorammfrontendAccountsInvalidate()
  const signAndSend = useWalletUiSignAndSend()
  const signer = useWalletUiSigner({ account })

  return useMutation({
    mutationFn: async () => await signAndSend(getIncrementInstruction({ anchorammfrontend: anchorammfrontend.address }), signer),
    onSuccess: async (tx) => {
      toastTx(tx)
      await invalidateAccounts()
    },
  })
}
