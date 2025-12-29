import { AnchorammfrontendAccount } from '@project/anchor'
import { UiWalletAccount } from '@wallet-ui/react'
import { Button } from '@/components/ui/button'

import { useAnchorammfrontendSetMutation } from '@/features/anchorammfrontend/data-access/use-anchorammfrontend-set-mutation'

export function AnchorammfrontendUiButtonSet({ account, anchorammfrontend }: { account: UiWalletAccount; anchorammfrontend: AnchorammfrontendAccount }) {
  const setMutation = useAnchorammfrontendSetMutation({ account, anchorammfrontend })

  return (
    <Button
      variant="outline"
      onClick={() => {
        const value = window.prompt('Set value to:', anchorammfrontend.data.count.toString() ?? '0')
        if (!value || parseInt(value) === anchorammfrontend.data.count || isNaN(parseInt(value))) {
          return
        }
        return setMutation.mutateAsync(parseInt(value))
      }}
      disabled={setMutation.isPending}
    >
      Set
    </Button>
  )
}
