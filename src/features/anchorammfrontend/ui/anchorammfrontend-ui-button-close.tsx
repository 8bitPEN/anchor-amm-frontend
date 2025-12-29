import { AnchorammfrontendAccount } from '@project/anchor'
import { UiWalletAccount } from '@wallet-ui/react'
import { Button } from '@/components/ui/button'

import { useAnchorammfrontendCloseMutation } from '@/features/anchorammfrontend/data-access/use-anchorammfrontend-close-mutation'

export function AnchorammfrontendUiButtonClose({ account, anchorammfrontend }: { account: UiWalletAccount; anchorammfrontend: AnchorammfrontendAccount }) {
  const closeMutation = useAnchorammfrontendCloseMutation({ account, anchorammfrontend })

  return (
    <Button
      variant="destructive"
      onClick={() => {
        if (!window.confirm('Are you sure you want to close this account?')) {
          return
        }
        return closeMutation.mutateAsync()
      }}
      disabled={closeMutation.isPending}
    >
      Close
    </Button>
  )
}
