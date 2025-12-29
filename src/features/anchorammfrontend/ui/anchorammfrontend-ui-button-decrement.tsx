import { AnchorammfrontendAccount } from '@project/anchor'
import { UiWalletAccount } from '@wallet-ui/react'
import { Button } from '@/components/ui/button'

import { useAnchorammfrontendDecrementMutation } from '../data-access/use-anchorammfrontend-decrement-mutation'

export function AnchorammfrontendUiButtonDecrement({ account, anchorammfrontend }: { account: UiWalletAccount; anchorammfrontend: AnchorammfrontendAccount }) {
  const decrementMutation = useAnchorammfrontendDecrementMutation({ account, anchorammfrontend })

  return (
    <Button variant="outline" onClick={() => decrementMutation.mutateAsync()} disabled={decrementMutation.isPending}>
      Decrement
    </Button>
  )
}
