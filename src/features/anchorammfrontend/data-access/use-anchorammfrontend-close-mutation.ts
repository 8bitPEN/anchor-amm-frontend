import { AnchorammfrontendAccount, getCloseInstruction } from '@project/anchor'
import { useMutation } from '@tanstack/react-query'
import { UiWalletAccount, useWalletUiSigner } from '@wallet-ui/react'
import { useWalletUiSignAndSend } from '@wallet-ui/react-gill'
import { toastTx } from '@/components/toast-tx'
import { useAnchorammfrontendAccountsInvalidate } from './use-anchorammfrontend-accounts-invalidate'

export function useAnchorammfrontendCloseMutation({ account, anchorammfrontend }: { account: UiWalletAccount; anchorammfrontend: AnchorammfrontendAccount }) {
  const invalidateAccounts = useAnchorammfrontendAccountsInvalidate()
  const signAndSend = useWalletUiSignAndSend()
  const signer = useWalletUiSigner({ account })

  return useMutation({
    mutationFn: async () => {
      return await signAndSend(getCloseInstruction({ payer: signer, anchorammfrontend: anchorammfrontend.address }), signer)
    },
    onSuccess: async (tx) => {
      toastTx(tx)
      await invalidateAccounts()
    },
  })
}
