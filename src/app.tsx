import { AppProviders } from '@/components/app-providers.tsx'
import { Route, Routes } from 'react-router'
import DashboardFeature from '@/features/dashboard/dashboard-feature.tsx'
import { Toaster } from '@/components/ui/sonner'

export function App() {
  return (
    <AppProviders>
      <Routes>
        <Route path="/" element={<DashboardFeature />} />
      </Routes>
      <Toaster closeButton />
    </AppProviders>
  )
}
