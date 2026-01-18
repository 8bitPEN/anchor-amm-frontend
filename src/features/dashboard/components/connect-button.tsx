import { useConnector } from '@solana/connector/react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { WalletModal } from './wallet-modal';
import { WalletDropdownContent } from './wallet-dropdown-content';
import { Wallet, ChevronDown } from 'lucide-react';

// Corner bracket component for reuse
function CornerBrackets({ color = 'neon-green' }: { color?: string }) {
    const borderColor = `border-[rgb(var(--${color}))]`;
    return (
        <>
            <div className={`absolute top-0 left-0 w-2 h-2 sm:w-2.5 sm:h-2.5 border-t-2 border-l-2 ${borderColor}`} />
            <div className={`absolute top-0 right-0 w-2 h-2 sm:w-2.5 sm:h-2.5 border-t-2 border-r-2 ${borderColor}`} />
            <div className={`absolute bottom-0 left-0 w-2 h-2 sm:w-2.5 sm:h-2.5 border-b-2 border-l-2 ${borderColor}`} />
            <div className={`absolute bottom-0 right-0 w-2 h-2 sm:w-2.5 sm:h-2.5 border-b-2 border-r-2 ${borderColor}`} />
        </>
    );
}

// Status indicator dot
function StatusDot({ online, className = '' }: { online: boolean; className?: string }) {
    return (
        <span className={`relative flex h-2 w-2 ${className}`}>
            {online && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[rgb(var(--neon-green))] opacity-75" />
            )}
            <span className={`relative inline-flex rounded-full h-2 w-2 ${online ? 'bg-[rgb(var(--neon-green))]' : 'bg-[rgb(var(--neon-pink))]/50'}`} />
        </span>
    );
}

export function ConnectButton({ className }: { className?: string }) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const { isConnected, isConnecting, account, connector, walletConnectUri, clearWalletConnectUri } = useConnector();

    // Connected state
    if (isConnected && account && connector) {
        const shortAddress = `${account.slice(0, 4)}...${account.slice(-4)}`;
        const walletIcon = connector.icon || undefined;

        return (
            <DropdownMenu open={isDropdownOpen} onOpenChange={setIsDropdownOpen}>
                <DropdownMenuTrigger asChild>
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className={`group relative flex items-center gap-2 sm:gap-3 px-2.5 py-2 sm:px-4 sm:py-2.5 bg-[rgb(var(--cyber-bg-card))] border-2 border-[rgb(var(--neon-green))]/40 hover:border-[rgb(var(--neon-green))] hover:shadow-[0_0_25px_rgba(0,255,170,0.3)] transition-all duration-200 ${className}`}
                    >
                        <CornerBrackets />

                        {/* Scanline effect */}
                        <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-30">
                            <div className="absolute w-full h-px bg-gradient-to-r from-transparent via-[rgb(var(--neon-green))]/50 to-transparent animate-scanline" />
                        </div>

                        {/* Status indicator */}
                        <StatusDot online={true} />

                        {/* Wallet icon */}
                        <div className="relative w-5 h-5 sm:w-6 sm:h-6 rounded-sm border border-[rgb(var(--neon-green))]/50 overflow-hidden bg-[rgb(var(--cyber-bg-elevated))] flex items-center justify-center flex-shrink-0">
                            {walletIcon ? (
                                <img src={walletIcon} alt={connector.name} className="w-4 h-4 sm:w-5 sm:h-5 object-contain" />
                            ) : (
                                <Wallet className="w-3 h-3 sm:w-4 sm:h-4 text-[rgb(var(--neon-green))]" />
                            )}
                        </div>

                        {/* Address - truncate on mobile */}
                        <span className="font-mono-cyber text-xs sm:text-sm text-white tracking-wide truncate max-w-[60px] sm:max-w-none">
                            [{shortAddress}]
                        </span>

                        {/* Chevron */}
                        <motion.div
                            animate={{ rotate: isDropdownOpen ? 180 : 0 }}
                            transition={{ duration: 0.2 }}
                            className="flex-shrink-0"
                        >
                            <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[rgb(var(--neon-green))]/70" />
                        </motion.div>
                    </motion.button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                    align="end"
                    sideOffset={8}
                    collisionPadding={16}
                    className="p-0 border-0 bg-transparent shadow-none"
                >
                    <WalletDropdownContent
                        selectedAccount={String(account)}
                        walletIcon={walletIcon}
                        walletName={connector.name}
                        onClose={() => setIsDropdownOpen(false)}
                    />
                </DropdownMenuContent>
            </DropdownMenu>
        );
    }

    // Disconnected / Connecting state
    return (
        <>
            <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setIsModalOpen(true)}
                disabled={isConnecting}
                className={`group relative flex items-center gap-2 sm:gap-3 px-3 py-2 sm:px-5 sm:py-2.5 bg-[rgb(var(--cyber-bg-card))] border-2 border-[rgb(var(--neon-green))]/40 hover:border-[rgb(var(--neon-green))] hover:shadow-[0_0_25px_rgba(0,255,170,0.4)] hover:bg-[rgb(var(--neon-green))]/5 disabled:opacity-70 disabled:cursor-not-allowed transition-all duration-200 ${className}`}
            >
                <CornerBrackets />

                {/* Status indicator */}
                <StatusDot online={false} />

                {/* Text content */}
                <AnimatePresence mode="wait">
                    {isConnecting ? (
                        <motion.span
                            key="connecting"
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -5 }}
                            className="font-mono-cyber text-xs sm:text-sm text-[rgb(var(--neon-cyan))] tracking-widest"
                        >
                            <span className="animate-pulse">[LINKING...]</span>
                        </motion.span>
                    ) : (
                        <motion.span
                            key="connect"
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -5 }}
                            className="font-mono-cyber text-xs sm:text-sm text-[rgb(var(--neon-green))] tracking-widest group-hover:text-white transition-colors"
                        >
                            <span className="hidden xs:inline">[CONNECT_WALLET]</span>
                            <span className="xs:hidden">[CONNECT]</span>
                        </motion.span>
                    )}
                </AnimatePresence>

                {/* Hover glow line */}
                <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[rgb(var(--neon-green))] to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            </motion.button>

            <WalletModal
                open={isModalOpen}
                onOpenChange={open => {
                    setIsModalOpen(open);
                    if (!open) clearWalletConnectUri();
                }}
                walletConnectUri={walletConnectUri}
                onClearWalletConnectUri={clearWalletConnectUri}
            />
        </>
    );
}
