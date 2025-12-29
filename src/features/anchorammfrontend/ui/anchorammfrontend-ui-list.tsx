import { AnchorammfrontendUiCard } from './anchorammfrontend-ui-card'
import { useAnchorammfrontendAccountsQuery } from '@/features/anchorammfrontend/data-access/use-anchorammfrontend-accounts-query'
import { UiWalletAccount } from '@wallet-ui/react'

export function AnchorammfrontendUiList({ account }: { account: UiWalletAccount }) {
  const anchorammfrontendAccountsQuery = useAnchorammfrontendAccountsQuery()

  if (anchorammfrontendAccountsQuery.isLoading) {
    return <span className="loading loading-spinner loading-lg"></span>
  }

  if (!anchorammfrontendAccountsQuery.data?.length) {
    return (
      <div className="text-center">
        <h2 className={'text-2xl'}>No accounts</h2>
        No accounts found. Initialize one to get started.
      </div>
    )
  }

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      {anchorammfrontendAccountsQuery.data?.map((anchorammfrontend) => (
        <AnchorammfrontendUiCard account={account} key={anchorammfrontend.address} anchorammfrontend={anchorammfrontend} />
      ))}
    </div>
  )
}
