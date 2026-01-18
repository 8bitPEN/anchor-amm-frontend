import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Menu, X, Globe, ChevronDown } from 'lucide-react'
import { ThemeSelect } from '@/components/theme-select'
import { Link, useLocation } from 'react-router'
import { ClusterElement } from '@solana/connector/react'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'

export function AppHeader({ links = [] }: { links: { label: string; path: string }[] }) {
  const { pathname } = useLocation()
  const [showMenu, setShowMenu] = useState(false)

  function isActive(path: string) {
    return path === '/' ? pathname === '/' : pathname.startsWith(path)
  }

  return (
    <header className="relative z-50 px-4 py-2 bg-card/50">
      <div className="mx-auto flex justify-between items-center">
        <div className="flex items-baseline gap-4">
          <Link to="/" className="text-xl hover:text-neutral-500 dark:hover:text-white">
            <span>Anchor AMM</span>
          </Link>
          <div className="hidden md:flex items-center">
            <ul className="flex gap-4 flex-nowrap items-center">
              {links.map(({ label, path }) => (
                <li key={path}>
                  <Link
                    className={`hover:text-neutral-500 dark:hover:text-white ${isActive(path) ? 'text-neutral-500 dark:text-white' : ''}`}
                    to={path}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setShowMenu(!showMenu)}>
          {showMenu ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </Button>

        <div className="hidden md:flex items-center gap-4">
          <ClusterElement
            render={({ cluster, clusters, setCluster }) => (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-2 px-3 py-2 border border-[rgb(var(--neon-green))]/30 hover:border-[rgb(var(--neon-green))]/60 transition-all bg-[rgb(var(--cyber-bg-card))]">
                    <Globe className="w-4 h-4 text-[rgb(var(--neon-green))]" />
                    <span className="font-mono-cyber text-xs text-[rgb(var(--neon-green))]">
                      {cluster?.label?.toUpperCase() || 'NETWORK'}
                    </span>
                    <ChevronDown className="w-3 h-3 text-[rgb(var(--neon-green))]/60" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="bg-[rgb(var(--cyber-bg-deep))] border-2 border-[rgb(var(--neon-green))]/40 rounded-none"
                >
                  {clusters.map(c => (
                    <DropdownMenuItem
                      key={c.id}
                      onClick={() => setCluster(c.id)}
                      className={`font-mono-cyber text-xs cursor-pointer rounded-none ${
                        cluster?.id === c.id
                          ? 'text-[rgb(var(--neon-green))] bg-[rgb(var(--neon-green))]/10'
                          : 'text-white/70 hover:text-white hover:bg-[rgb(var(--neon-green))]/5'
                      }`}
                    >
                      {cluster?.id === c.id && '> '}{c.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          />
          <ThemeSelect />
        </div>

        {showMenu && (
          <div className="md:hidden fixed inset-x-0 top-[52px] bottom-0 bg-neutral-100/95 dark:bg-neutral-900/95 backdrop-blur-sm">
            <div className="flex flex-col p-4 gap-4 border-t dark:border-neutral-800">
              <div className="flex justify-end items-center gap-4">
                <ClusterElement
                  render={({ cluster, clusters, setCluster }) => (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button className="flex items-center gap-2 px-3 py-2 border border-[rgb(var(--neon-green))]/30 hover:border-[rgb(var(--neon-green))]/60 transition-all bg-[rgb(var(--cyber-bg-card))]">
                          <Globe className="w-4 h-4 text-[rgb(var(--neon-green))]" />
                          <span className="font-mono-cyber text-xs text-[rgb(var(--neon-green))]">
                            {cluster?.label?.toUpperCase() || 'NETWORK'}
                          </span>
                          <ChevronDown className="w-3 h-3 text-[rgb(var(--neon-green))]/60" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        className="bg-[rgb(var(--cyber-bg-deep))] border-2 border-[rgb(var(--neon-green))]/40 rounded-none"
                      >
                        {clusters.map(c => (
                          <DropdownMenuItem
                            key={c.id}
                            onClick={() => setCluster(c.id)}
                            className={`font-mono-cyber text-xs cursor-pointer rounded-none ${
                              cluster?.id === c.id
                                ? 'text-[rgb(var(--neon-green))] bg-[rgb(var(--neon-green))]/10'
                                : 'text-white/70 hover:text-white hover:bg-[rgb(var(--neon-green))]/5'
                            }`}
                          >
                            {cluster?.id === c.id && '> '}{c.label}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                />
                <ThemeSelect />
              </div>
              <ul className="flex flex-col gap-4">
                {links.map(({ label, path }) => (
                  <li key={path}>
                    <Link
                      className={`block text-lg py-2  ${isActive(path) ? 'text-foreground' : 'text-muted-foreground'} hover:text-foreground`}
                      to={path}
                      onClick={() => setShowMenu(false)}
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
