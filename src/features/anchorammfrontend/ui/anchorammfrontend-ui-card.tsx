import { AnchorammfrontendAccount } from '@project/anchor'
import { ellipsify, UiWalletAccount } from '@wallet-ui/react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AppExplorerLink } from '@/components/app-explorer-link'
import { AnchorammfrontendUiButtonClose } from './anchorammfrontend-ui-button-close'
import { AnchorammfrontendUiButtonDecrement } from './anchorammfrontend-ui-button-decrement'
import { AnchorammfrontendUiButtonIncrement } from './anchorammfrontend-ui-button-increment'
import { AnchorammfrontendUiButtonSet } from './anchorammfrontend-ui-button-set'

export function AnchorammfrontendUiCard({ account, anchorammfrontend }: { account: UiWalletAccount; anchorammfrontend: AnchorammfrontendAccount }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Anchorammfrontend: {anchorammfrontend.data.count}</CardTitle>
        <CardDescription>
          Account: <AppExplorerLink address={anchorammfrontend.address} label={ellipsify(anchorammfrontend.address)} />
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex gap-4 justify-evenly">
          <AnchorammfrontendUiButtonIncrement account={account} anchorammfrontend={anchorammfrontend} />
          <AnchorammfrontendUiButtonSet account={account} anchorammfrontend={anchorammfrontend} />
          <AnchorammfrontendUiButtonDecrement account={account} anchorammfrontend={anchorammfrontend} />
          <AnchorammfrontendUiButtonClose account={account} anchorammfrontend={anchorammfrontend} />
        </div>
      </CardContent>
    </Card>
  )
}
