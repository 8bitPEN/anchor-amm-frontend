import { ANCHORAMMFRONTEND_PROGRAM_ADDRESS } from '@project/anchor'
import { AppExplorerLink } from '@/components/app-explorer-link'
import { ellipsify } from '@wallet-ui/react'

export function AnchorammfrontendUiProgramExplorerLink() {
  return <AppExplorerLink address={ANCHORAMMFRONTEND_PROGRAM_ADDRESS} label={ellipsify(ANCHORAMMFRONTEND_PROGRAM_ADDRESS)} />
}
