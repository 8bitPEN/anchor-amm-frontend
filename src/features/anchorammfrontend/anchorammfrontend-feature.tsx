import { useSolana } from '@/components/solana/use-solana'
import { WalletDropdown } from '@/components/wallet-dropdown'
import { AppHero } from '@/components/app-hero'
import { AnchorammfrontendUiButtonInitialize } from './ui/anchorammfrontend-ui-button-initialize'
import { AnchorammfrontendUiList } from './ui/anchorammfrontend-ui-list'
import { AnchorammfrontendUiProgramExplorerLink } from './ui/anchorammfrontend-ui-program-explorer-link'
import { AnchorammfrontendUiProgramGuard } from './ui/anchorammfrontend-ui-program-guard'

export default function AnchorammfrontendFeature() {
  const { account } = useSolana()

  return (
    <AnchorammfrontendUiProgramGuard>
      <AppHero
        title="Anchorammfrontend"
        subtitle={
          account
            ? "Initialize a new anchorammfrontend onchain by clicking the button. Use the program's methods (increment, decrement, set, and close) to change the state of the account."
            : 'Select a wallet to run the program.'
        }
      >
        <p className="mb-6">
          <AnchorammfrontendUiProgramExplorerLink />
        </p>
        {account ? (
          <AnchorammfrontendUiButtonInitialize account={account} />
        ) : (
          <div style={{ display: 'inline-block' }}>
            <WalletDropdown />
          </div>
        )}
      </AppHero>
      {account ? <AnchorammfrontendUiList account={account} /> : null}
    </AnchorammfrontendUiProgramGuard>
  )
}
