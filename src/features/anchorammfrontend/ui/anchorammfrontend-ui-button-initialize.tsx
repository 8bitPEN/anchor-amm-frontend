import { Button } from '@/components/ui/button'
import { UiWalletAccount } from '@wallet-ui/react'

import { useAnchorammfrontendInitializeMutation } from '@/features/anchorammfrontend/data-access/use-anchorammfrontend-initialize-mutation'

export function AnchorammfrontendUiButtonInitialize({ account }: { account: UiWalletAccount }) {
  const mutationInitialize = useAnchorammfrontendInitializeMutation({ account })

  return (
    <Button onClick={() => mutationInitialize.mutateAsync()} disabled={mutationInitialize.isPending}>
      Initialize Anchorammfrontend {mutationInitialize.isPending && '...'}
    </Button>
  )
}
