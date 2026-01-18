import { BalanceElement, DisconnectElement } from '@solana/connector/react';
import { Wallet, Copy, Check, RefreshCw, LogOut, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { motion } from 'framer-motion';

interface WalletDropdownContentProps {
    selectedAccount: string;
    walletIcon?: string;
    walletName: string;
    onClose?: () => void;
}

// Corner brackets for cyberpunk frame
function CornerBrackets({ size = 'md' }: { size?: 'sm' | 'md' }) {
    const sizeClass = size === 'sm' ? 'w-2 h-2' : 'w-3 h-3';
    return (
        <>
            <div className={`absolute top-0 left-0 ${sizeClass} border-t-2 border-l-2 border-[rgb(var(--neon-green))]`} />
            <div className={`absolute top-0 right-0 ${sizeClass} border-t-2 border-r-2 border-[rgb(var(--neon-green))]`} />
            <div className={`absolute bottom-0 left-0 ${sizeClass} border-b-2 border-l-2 border-[rgb(var(--neon-green))]`} />
            <div className={`absolute bottom-0 right-0 ${sizeClass} border-b-2 border-r-2 border-[rgb(var(--neon-green))]`} />
        </>
    );
}

export function WalletDropdownContent({ selectedAccount, walletIcon, walletName, onClose }: WalletDropdownContentProps) {
    const [copied, setCopied] = useState(false);
    const shortAddress = `${selectedAccount.slice(0, 6)}...${selectedAccount.slice(-4)}`;

    const handleCopy = () => {
        navigator.clipboard.writeText(selectedAccount);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const openExplorer = () => {
        window.open(`https://explorer.solana.com/address/${selectedAccount}`, '_blank');
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.2 }}
            className="relative w-full sm:w-[340px] max-w-[calc(100vw-2rem)] bg-[rgb(var(--cyber-bg-deep))] border-2 border-[rgb(var(--neon-green))]/40 shadow-[0_0_20px_rgba(0,255,170,0.15)]"
        >
            <CornerBrackets />

            {/* Scanline effect */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-20">
                <div className="absolute w-full h-px bg-gradient-to-r from-transparent via-[rgb(var(--neon-green))]/50 to-transparent animate-scanline" />
            </div>

            {/* Grid background */}
            <div
                className="absolute inset-0 pointer-events-none opacity-5"
                style={{
                    backgroundImage: `
                        repeating-linear-gradient(90deg, rgba(0,255,170,0.1) 0px, transparent 1px, transparent 25px),
                        repeating-linear-gradient(0deg, rgba(0,255,170,0.1) 0px, transparent 1px, transparent 25px)
                    `
                }}
            />

            {/* Header */}
            <div className="relative p-4 border-b border-[rgb(var(--neon-green))]/20">
                <div className="flex items-center gap-3">
                    {/* Wallet icon with neon ring */}
                    <div className="relative">
                        <div className="absolute -inset-1 bg-[rgb(var(--neon-green))]/20 rounded-sm blur-sm" />
                        <div className="relative w-12 h-12 rounded-sm border-2 border-[rgb(var(--neon-green))]/50 overflow-hidden bg-[rgb(var(--cyber-bg-card))] flex items-center justify-center">
                            {walletIcon ? (
                                <img src={walletIcon} alt={walletName} className="w-8 h-8 object-contain" />
                            ) : (
                                <Wallet className="w-6 h-6 text-[rgb(var(--neon-green))]" />
                            )}
                        </div>
                        {/* Online indicator */}
                        <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-[rgb(var(--neon-green))] rounded-full border-2 border-[rgb(var(--cyber-bg-deep))]">
                            <span className="absolute inset-0 bg-[rgb(var(--neon-green))] rounded-full animate-ping opacity-75" />
                        </div>
                    </div>

                    {/* Address and wallet info */}
                    <div className="flex-1 min-w-0">
                        <div className="font-mono-cyber text-white text-sm tracking-wide">
                            [{shortAddress}]
                        </div>
                        <div className="font-mono-cyber text-[10px] text-[rgb(var(--neon-green))]/60 mt-0.5">
                            {walletName.toUpperCase()} // CONNECTED
                        </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex gap-1.5">
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={handleCopy}
                            className="p-2 border border-[rgb(var(--neon-green))]/30 hover:border-[rgb(var(--neon-green))] hover:bg-[rgb(var(--neon-green))]/10 transition-all"
                            title="Copy address"
                        >
                            {copied ? (
                                <Check className="w-3.5 h-3.5 text-[rgb(var(--neon-green))]" />
                            ) : (
                                <Copy className="w-3.5 h-3.5 text-[rgb(var(--neon-green))]/70 hover:text-[rgb(var(--neon-green))]" />
                            )}
                        </motion.button>

                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={openExplorer}
                            className="p-2 border border-[rgb(var(--neon-green))]/30 hover:border-[rgb(var(--neon-cyan))] hover:bg-[rgb(var(--neon-cyan))]/10 transition-all"
                            title="View in explorer"
                        >
                            <ExternalLink className="w-3.5 h-3.5 text-[rgb(var(--neon-green))]/70 hover:text-[rgb(var(--neon-cyan))]" />
                        </motion.button>
                    </div>
                </div>
            </div>

            {/* Balance section */}
            <BalanceElement
                render={({ solBalance, isLoading, refetch }) => (
                    <div className="relative p-4 border-b border-[rgb(var(--neon-green))]/20">
                        <div className="flex items-center justify-between mb-2">
                            <span className="font-mono-cyber text-[10px] text-[rgb(var(--neon-green))]/60 tracking-widest">
                                BALANCE_SOL
                            </span>
                            <motion.button
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.9 }}
                                onClick={() => refetch()}
                                className="p-1 hover:bg-[rgb(var(--neon-green))]/10 transition-colors"
                            >
                                <RefreshCw className={`w-3 h-3 text-[rgb(var(--neon-green))]/50 ${isLoading ? 'animate-spin' : ''}`} />
                            </motion.button>
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className="font-display-cyber text-3xl text-white tracking-wide">
                                {solBalance?.toFixed(4) ?? '---'}
                            </span>
                            <span className="font-mono-cyber text-sm text-[rgb(var(--neon-green))]/70">
                                SOL
                            </span>
                        </div>
                        {/* Decorative line */}
                        <div className="absolute bottom-0 left-4 right-4 h-px bg-gradient-to-r from-transparent via-[rgb(var(--neon-green))]/30 to-transparent" />
                    </div>
                )}
            />

            {/* Disconnect button */}
            <div className="relative p-4">
                <DisconnectElement
                    render={({ disconnect, disconnecting }) => (
                        <motion.button
                            whileHover={{ scale: 1.01 }}
                            whileTap={{ scale: 0.99 }}
                            onClick={() => {
                                disconnect();
                                onClose?.();
                            }}
                            disabled={disconnecting}
                            className="relative w-full flex items-center justify-center gap-2 py-3 border-2 border-[rgb(var(--neon-pink))]/50 bg-[rgb(var(--neon-pink))]/10 hover:border-[rgb(var(--neon-pink))] hover:bg-[rgb(var(--neon-pink))]/20 hover:shadow-[0_0_20px_rgba(255,0,110,0.3)] transition-all disabled:opacity-50"
                        >
                            {/* Corner brackets - pink */}
                            <div className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-[rgb(var(--neon-pink))]" />
                            <div className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-[rgb(var(--neon-pink))]" />
                            <div className="absolute bottom-0 left-0 w-2 h-2 border-b-2 border-l-2 border-[rgb(var(--neon-pink))]" />
                            <div className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-[rgb(var(--neon-pink))]" />

                            <LogOut className="w-4 h-4 text-[rgb(var(--neon-pink))]" />
                            <span className="font-mono-cyber text-sm text-[rgb(var(--neon-pink))] tracking-widest">
                                {disconnecting ? '[DISCONNECTING...]' : '[DISCONNECT]'}
                            </span>
                        </motion.button>
                    )}
                />
            </div>
        </motion.div>
    );
}
