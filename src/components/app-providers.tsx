import { ThemeProvider } from '@/components/theme-provider'
import { ReactQueryProvider } from './react-query-provider'
import { AppProvider } from '@solana/connector/react'
import { getDefaultConfig, getDefaultMobileConfig } from '@solana/connector/headless'
import React, { useMemo } from 'react'

export function AppProviders({ children }: Readonly<{ children: React.ReactNode }>) {
  const connectorConfig = useMemo(() => {
    return getDefaultConfig({
      appName: 'Anchor AMM',
      autoConnect: true,
      enableMobile: true,
    })
  }, [])

  const mobile = useMemo(() => {
    return getDefaultMobileConfig({
      appName: 'Anchor AMM',
    })
  }, [])

  return (
    <ReactQueryProvider>
      <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
        <AppProvider connectorConfig={connectorConfig} mobile={mobile}>
          {children}
        </AppProvider>
      </ThemeProvider>
    </ReactQueryProvider>
  )
}
