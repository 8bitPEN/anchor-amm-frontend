import { AnchorammfrontendAccount } from '@project/anchor'
import { UiWalletAccount } from '@wallet-ui/react'
import { Button } from '@/components/ui/button'
import { useAnchorammfrontendIncrementMutation } from '../data-access/use-anchorammfrontend-increment-mutation'

export function AnchorammfrontendUiButtonIncrement({ account, anchorammfrontend }: { account: UiWalletAccount; anchorammfrontend: AnchorammfrontendAccount }) {
  const incrementMutation = useAnchorammfrontendIncrementMutation({ account, anchorammfrontend })

  return (
    <Button variant="outline" onClick={() => incrementMutation.mutateAsync()} disabled={incrementMutation.isPending}>
      Increment
    </Button>
  )
}
