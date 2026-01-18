'use client';

import { useConnector, type WalletConnectorId, type WalletConnectorMetadata } from '@solana/connector/react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Wallet, X, ChevronDown, Loader2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// Corner brackets for cyberpunk frame
function CornerBrackets() {
    return (
        <>
            <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[rgb(var(--neon-green))]" />
            <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[rgb(var(--neon-green))]" />
            <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[rgb(var(--neon-green))]" />
            <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[rgb(var(--neon-green))]" />
        </>
    );
}

interface WalletModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    walletConnectUri?: string;
    onClearWalletConnectUri?: () => void;
}

export function WalletModal({ open, onOpenChange, walletConnectUri, onClearWalletConnectUri }: WalletModalProps) {
    const { walletStatus, isConnecting, connectorId, connectors, connectWallet, disconnectWallet } = useConnector();
    const status = walletStatus.status;
    const [connectingConnectorId, setConnectingConnectorId] = useState<WalletConnectorId | null>(null);
    const [recentlyConnectedConnectorId, setRecentlyConnectedConnectorId] = useState<WalletConnectorId | null>(null);
    const [showAllWallets, setShowAllWallets] = useState(false);

    useEffect(() => {
        const recent = localStorage.getItem('recentlyConnectedConnectorId');
        if (recent) setRecentlyConnectedConnectorId(recent as WalletConnectorId);
    }, []);

    useEffect(() => {
        if (status !== 'connected') return;
        if (!connectorId) return;
        localStorage.setItem('recentlyConnectedConnectorId', connectorId);
        setRecentlyConnectedConnectorId(connectorId);
    }, [status, connectorId]);

    function cancelConnection() {
        onClearWalletConnectUri?.();
        setConnectingConnectorId(null);
        disconnectWallet().catch(() => { });
    }

    const handleSelectWallet = async (connector: WalletConnectorMetadata) => {
        setConnectingConnectorId(connector.id);
        try {
            if (connector.name === 'WalletConnect') {
                onClearWalletConnectUri?.();
            }
            await connectWallet(connector.id);
            localStorage.setItem('recentlyConnectedConnectorId', connector.id);
            setRecentlyConnectedConnectorId(connector.id);
            if (connector.name !== 'WalletConnect') onOpenChange(false);
        } catch (error) {
            console.error('Failed to connect:', error);
        } finally {
            setConnectingConnectorId(null);
        }
    };

    const readyConnectors = connectors.filter(c => c.ready);
    const primaryWallets = readyConnectors.slice(0, 4);
    const otherWallets = readyConnectors.slice(4);

    // Sort to put recently connected first
    const sortedPrimaryWallets = [...primaryWallets].sort((a, b) => {
        if (a.id === recentlyConnectedConnectorId) return -1;
        if (b.id === recentlyConnectedConnectorId) return 1;
        return 0;
    });

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md p-0 gap-0 bg-[rgb(var(--cyber-bg-deep))] border-2 border-[rgb(var(--neon-green))]/40 rounded-none shadow-[0_0_60px_rgba(0,255,170,0.15)] overflow-hidden [&>button]:hidden">
                {/* Corner brackets */}
                <CornerBrackets />

                {/* Scanline effect */}
                <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-30">
                    <div className="absolute w-full h-0.5 bg-gradient-to-r from-transparent via-[rgb(var(--neon-green))]/40 to-transparent animate-scanline" />
                </div>

                {/* Grid background */}
                <div
                    className="absolute inset-0 pointer-events-none opacity-5"
                    style={{
                        backgroundImage: `
                            repeating-linear-gradient(90deg, rgba(0,255,170,0.1) 0px, transparent 1px, transparent 30px),
                            repeating-linear-gradient(0deg, rgba(0,255,170,0.1) 0px, transparent 1px, transparent 30px)
                        `
                    }}
                />

                {/* Header */}
                <div className="relative p-5 border-b border-[rgb(var(--neon-green))]/20">
                    <div className="flex items-center justify-between">
                        <div>
                            <DialogTitle className="font-display-cyber text-xl text-[rgb(var(--neon-green))] tracking-wider">
                                LINK_WALLET
                            </DialogTitle>
                            <p className="font-mono-cyber text-xs text-[rgb(var(--neon-green))]/50 mt-1">
                                SELECT_INTERFACE //
                            </p>
                        </div>
                        <button
                            onClick={() => onOpenChange(false)}
                            className="p-2 border border-[rgb(var(--neon-green))]/30 hover:border-[rgb(var(--neon-pink))] hover:bg-[rgb(var(--neon-pink))]/10 transition-all group"
                        >
                            <X className="w-4 h-4 text-[rgb(var(--neon-green))]/70 group-hover:text-[rgb(var(--neon-pink))]" />
                        </button>
                    </div>
                </div>

                {/* Wallet list */}
                <div className="relative p-5 space-y-3 max-h-[60vh] overflow-y-auto">
                    <AnimatePresence>
                        {sortedPrimaryWallets.map((connector, index) => {
                            const isRecent = connector.id === recentlyConnectedConnectorId;
                            const isCurrentlyConnecting = connectingConnectorId === connector.id;

                            return (
                                <motion.button
                                    key={connector.id}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: index * 0.05 }}
                                    onClick={() => handleSelectWallet(connector)}
                                    disabled={isConnecting}
                                    className={`group relative w-full flex items-center gap-4 p-4 border-2 transition-all duration-200 disabled:opacity-50 ${
                                        isRecent
                                            ? 'bg-[rgb(var(--neon-green))]/10 border-[rgb(var(--neon-green))]/50 hover:border-[rgb(var(--neon-green))]'
                                            : 'bg-[rgb(var(--cyber-bg-card))] border-[rgb(var(--neon-green))]/20 hover:border-[rgb(var(--neon-green))]/60 hover:bg-[rgb(var(--neon-green))]/5'
                                    }`}
                                >
                                    {/* Terminal prompt */}
                                    <span className="font-mono-cyber text-[rgb(var(--neon-green))]/50 text-sm">
                                        {'>'}
                                    </span>

                                    {/* Wallet icon */}
                                    <div className="relative w-10 h-10 rounded-sm border border-[rgb(var(--neon-green))]/30 overflow-hidden bg-[rgb(var(--cyber-bg-elevated))] flex items-center justify-center group-hover:border-[rgb(var(--neon-green))]/60 transition-colors">
                                        {connector.icon ? (
                                            <img src={connector.icon} alt={connector.name} className="w-7 h-7 object-contain" />
                                        ) : (
                                            <Wallet className="w-5 h-5 text-[rgb(var(--neon-green))]" />
                                        )}
                                    </div>

                                    {/* Wallet name */}
                                    <div className="flex-1 text-left">
                                        <span className="font-mono-cyber text-white text-sm tracking-wide block">
                                            [{connector.name.toUpperCase().replace(/\s+/g, '_')}]
                                        </span>
                                        {isRecent && (
                                            <span className="font-mono-cyber text-[10px] text-[rgb(var(--neon-cyan))]">
                                                RECENT
                                            </span>
                                        )}
                                    </div>

                                    {/* Loading or arrow indicator */}
                                    {isCurrentlyConnecting ? (
                                        <Loader2 className="w-4 h-4 text-[rgb(var(--neon-cyan))] animate-spin" />
                                    ) : (
                                        <span className="font-mono-cyber text-[rgb(var(--neon-green))]/30 group-hover:text-[rgb(var(--neon-green))] transition-colors">
                                            {'>>'}
                                        </span>
                                    )}

                                    {/* Hover glow */}
                                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[rgb(var(--neon-green))]/50 to-transparent" />
                                    </div>
                                </motion.button>
                            );
                        })}
                    </AnimatePresence>

                    {/* More wallets toggle */}
                    {otherWallets.length > 0 && (
                        <div className="pt-2">
                            <button
                                onClick={() => setShowAllWallets(!showAllWallets)}
                                className="w-full flex items-center justify-center gap-2 py-3 border border-dashed border-[rgb(var(--neon-green))]/30 hover:border-[rgb(var(--neon-green))]/60 hover:bg-[rgb(var(--neon-green))]/5 transition-all"
                            >
                                <span className="font-mono-cyber text-xs text-[rgb(var(--neon-green))]/70">
                                    [{showAllWallets ? '-' : '+'} MORE_INTERFACES ({otherWallets.length})]
                                </span>
                                <motion.div
                                    animate={{ rotate: showAllWallets ? 180 : 0 }}
                                    transition={{ duration: 0.2 }}
                                >
                                    <ChevronDown className="w-3 h-3 text-[rgb(var(--neon-green))]/50" />
                                </motion.div>
                            </button>

                            <AnimatePresence>
                                {showAllWallets && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: 'auto', opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        className="overflow-hidden"
                                    >
                                        <div className="grid grid-cols-2 gap-2 pt-3">
                                            {otherWallets.map((connector) => (
                                                <button
                                                    key={connector.id}
                                                    onClick={() => handleSelectWallet(connector)}
                                                    disabled={isConnecting}
                                                    className="flex items-center gap-2 p-3 bg-[rgb(var(--cyber-bg-card))] border border-[rgb(var(--neon-green))]/20 hover:border-[rgb(var(--neon-green))]/50 hover:bg-[rgb(var(--neon-green))]/5 transition-all disabled:opacity-50"
                                                >
                                                    <div className="w-6 h-6 rounded-sm overflow-hidden bg-[rgb(var(--cyber-bg-elevated))] flex items-center justify-center">
                                                        {connector.icon ? (
                                                            <img src={connector.icon} alt={connector.name} className="w-5 h-5 object-contain" />
                                                        ) : (
                                                            <Wallet className="w-3 h-3 text-[rgb(var(--neon-green))]" />
                                                        )}
                                                    </div>
                                                    <span className="font-mono-cyber text-xs text-white/80 truncate">
                                                        {connector.name}
                                                    </span>
                                                </button>
                                            ))}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="relative p-4 border-t border-[rgb(var(--neon-green))]/20 bg-[rgb(var(--cyber-bg-card))]/50">
                    <p className="font-mono-cyber text-[10px] text-[rgb(var(--neon-green))]/40 text-center">
                        SECURE_CONNECTION // WALLET_STANDARD_PROTOCOL
                    </p>
                </div>
            </DialogContent>
        </Dialog>
    );
}
