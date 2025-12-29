import { AppProviders } from '@/components/app-providers.tsx'
import { AppLayout } from '@/components/app-layout.tsx'
import { AppRoutes } from '@/app-routes.tsx'
import { Route, Routes } from 'react-router'
import DashboardFeature from '@/features/dashboard/dashboard-feature.tsx'

const links: { label: string; path: string }[] = [
  //
  { label: 'Home', path: '/' },
  { label: 'Account', path: '/account' },
  { label: 'Anchorammfrontend Program', path: '/anchorammfrontend' },
]

export function App() {
  return (
    <AppProviders>
      <Routes>
        {/* Dashboard route - standalone without layout */}
        <Route path="/" element={<DashboardFeature />} />

        {/* All other routes - wrapped in AppLayout */}
        <Route
          path="/*"
          element={
            <AppLayout links={links}>
              <AppRoutes />
            </AppLayout>
          }
        />
      </Routes>
    </AppProviders>
  )
}
