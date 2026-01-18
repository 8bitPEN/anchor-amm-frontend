# Pipeit + ConnectorKit Integration Guide

> Complete reference documentation for using Pipeit (`@pipeit/core`) with ConnectorKit (`@solana/connector`) for building and executing Solana transactions in React applications.

---

## Table of Contents
1. [Setup & Provider Configuration](#1-setup--provider-configuration)
2. [Key Hooks from ConnectorKit](#2-key-hooks-from-connectorkit)
3. [Pipeit Core Concepts](#3-pipeit-core-concepts)
4. [Integration Patterns](#4-integration-patterns)
5. [createFlow API Reference](#5-createflow-api-reference)
6. [TransactionBuilder API Reference](#6-transactionbuilder-api-reference)
7. [Execution Strategies](#7-execution-strategies)
8. [React Patterns & Visual State Tracking](#8-react-patterns--visual-state-tracking)
9. [Complete Example: Custom Transaction Hook](#9-complete-example-custom-transaction-hook)

---

## 1. Setup & Provider Configuration

### Install Dependencies
```bash
pnpm add @pipeit/core @solana/connector @solana/kit
```

### Provider Setup (`providers.tsx`)
```tsx
'use client';

import { useMemo } from 'react';
import { AppProvider, getDefaultConfig, getDefaultMobileConfig } from '@solana/connector';
import type { ReactNode } from 'react';

export function Providers({ children }: { children: ReactNode }) {
    const connectorConfig = useMemo(() => {
        const customRpcUrl = process.env.NEXT_PUBLIC_SOLANA_RPC_URL;

        const clusters = [
            {
                id: 'solana:mainnet' as const,
                label: 'Mainnet',
                name: 'mainnet-beta' as const,
                url: customRpcUrl || 'https://api.mainnet-beta.solana.com',
            },
            {
                id: 'solana:devnet' as const,
                label: 'Devnet',
                name: 'devnet' as const,
                url: 'https://api.devnet.solana.com',
            },
            {
                id: 'solana:localnet' as const,
                label: 'Localnet',
                name: 'localnet' as const,
                url: 'http://localhost:8899',
            },
        ];

        return getDefaultConfig({
            appName: 'My Solana App',
            appUrl: 'http://localhost:3000',
            autoConnect: true,
            enableMobile: true,
            clusters,
        });
    }, []);

    const mobile = useMemo(() => getDefaultMobileConfig({
        appName: 'My Solana App',
        appUrl: 'http://localhost:3000',
    }), []);

    return (
        <AppProvider connectorConfig={connectorConfig} mobile={mobile}>
            {children}
        </AppProvider>
    );
}
```

---

## 2. Key Hooks from ConnectorKit

### `useConnector()` - Main Connection State
```tsx
import { useConnector } from '@solana/connector';

function MyComponent() {
    const {
        connected,           // boolean - is wallet connected
        connecting,          // boolean - is connection in progress
        selectedWallet,      // { name, icon } - connected wallet info
        selectedAccount,     // string - wallet address
        wallets,             // array of available wallets
        cluster,             // current cluster { id, label, name, url }
        disconnect,          // () => Promise<void>
    } = useConnector();
}
```

### `useKitTransactionSigner()` - Get Signer (CRITICAL FOR PIPEIT)
**This is the critical hook for pipeit integration!**
```tsx
import { useKitTransactionSigner } from '@solana/connector/react';

function MyComponent() {
    const {
        signer,  // TransactionModifyingSigner | null - kit-compatible signer
        ready,   // boolean - true when signer is available
    } = useKitTransactionSigner();

    // signer can be passed directly to pipeit's createFlow or TransactionBuilder
}
```

### `useConnectorClient()` - Get RPC Client
```tsx
import { useConnectorClient } from '@solana/connector';
import { createSolanaRpc, createSolanaRpcSubscriptions } from '@solana/kit';

function MyComponent() {
    const client = useConnectorClient();

    // Get RPC URL for current cluster
    const rpcUrl = client?.getRpcUrl();

    // Create @solana/kit RPC clients
    if (rpcUrl) {
        const rpc = createSolanaRpc(rpcUrl);
        const rpcSubscriptions = createSolanaRpcSubscriptions(rpcUrl.replace('http', 'ws'));
    }
}
```

### `useSolanaClient()` - Direct Kit Client (Alternative)
```tsx
import { useSolanaClient } from '@solana/connector/react';

function MyComponent() {
    const {
        client,      // SolanaClient | null - has rpc and rpcSubscriptions
        ready,       // boolean
        clusterType, // 'mainnet' | 'devnet' | etc
    } = useSolanaClient();

    // Direct access to rpc clients
    if (client) {
        const { rpc, rpcSubscriptions } = client;
    }
}
```

### `useCluster()` - Cluster Management
```tsx
import { useCluster } from '@solana/connector/react';

function MyComponent() {
    const {
        cluster,      // Current cluster
        clusters,     // All configured clusters
        setCluster,   // (id: SolanaClusterId) => Promise<void>
        isMainnet,    // boolean
        isDevnet,     // boolean
        isLocal,      // boolean
        explorerUrl,  // Solana Explorer base URL
    } = useCluster();
}
```

---

## 3. Pipeit Core Concepts

### Two Main APIs

**1. `createFlow()`** - For multi-step, complex transactions
- Automatic instruction batching
- Step dependencies and context passing
- Lifecycle hooks for state tracking
- Supports atomic groups

**2. `TransactionBuilder`** - For single transactions
- Simpler API for one-off transactions
- Direct control over transaction construction
- Priority fees and compute unit configuration

### FlowConfig Interface
```tsx
interface FlowConfig {
    rpc: Rpc<FlowRpcApi>;                    // RPC client
    rpcSubscriptions: RpcSubscriptions<...>; // WebSocket client
    signer: TransactionSigner;               // Wallet signer
    strategy?: 'auto' | 'batch' | 'sequential'; // default: 'auto'
    commitment?: 'processed' | 'confirmed' | 'finalized'; // default: 'confirmed'
    execution?: ExecutionConfig;             // Jito, TPU, parallel options
}
```

### FlowContext - Available in Step Callbacks
```tsx
interface FlowContext {
    signer: TransactionSigner;      // The wallet signer
    rpc: Rpc<FlowRpcApi>;           // RPC client for queries
    rpcSubscriptions: RpcSubscriptions<...>;
    results: Map<string, FlowStepResult>;  // All previous results
    get(stepName: string): FlowStepResult | undefined; // Helper
}
```

---

## 4. Integration Patterns

### Pattern A: Hook with createFlow (Recommended for Multi-Step)
```tsx
import { createFlow } from '@pipeit/core';
import { useMutation } from '@tanstack/react-query';
import { useKitTransactionSigner, useSolanaClient, useCluster } from '@solana/connector/react';

export function useMyTransaction() {
    const { client } = useSolanaClient();
    const { signer } = useKitTransactionSigner();
    const { cluster } = useCluster();

    return useMutation({
        mutationFn: async (params: MyParams) => {
            if (!signer || !client) {
                throw new Error('Wallet not connected');
            }

            const result = await createFlow({
                rpc: client.rpc,
                rpcSubscriptions: client.rpcSubscriptions,
                signer,
            })
                .step('my-step', (ctx) => {
                    return myInstruction({
                        signer: ctx.signer,
                        ...params,
                    });
                })
                .execute();

            return result.get('my-step')?.signature;
        },
    });
}
```

### Pattern B: Hook with TransactionBuilder (Simpler)
```tsx
import { TransactionBuilder } from '@pipeit/core';
import { useKitTransactionSigner } from '@solana/connector/react';
import { useConnectorClient } from '@solana/connector';
import { createSolanaRpc, createSolanaRpcSubscriptions } from '@solana/kit';

export function useSimpleTransaction() {
    const { signer, ready } = useKitTransactionSigner();
    const client = useConnectorClient();

    return useMutation({
        mutationFn: async (params: MyParams) => {
            if (!signer || !client) throw new Error('Not connected');

            const rpcUrl = client.getRpcUrl();
            const rpc = createSolanaRpc(rpcUrl);
            const rpcSubscriptions = createSolanaRpcSubscriptions(rpcUrl.replace('http', 'ws'));

            const signature = await new TransactionBuilder({
                rpc,
                priorityFee: 'medium',
                computeUnits: 'auto',
            })
                .setFeePayerSigner(signer)
                .addInstruction(myInstruction(params))
                .execute({
                    rpcSubscriptions,
                    commitment: 'confirmed',
                });

            return signature;
        },
    });
}
```

---

## 5. createFlow API Reference

### Basic Flow
```tsx
const result = await createFlow({ rpc, rpcSubscriptions, signer })
    .step('step-1', (ctx) => instruction1)
    .step('step-2', (ctx) => instruction2)
    .execute();

// Get results
const sig1 = result.get('step-1')?.signature;
const sig2 = result.get('step-2')?.signature;
```

### Async Steps
```tsx
.step('async-step', async (ctx) => {
    const data = await fetchSomeData();
    return myInstruction({ ...data, signer: ctx.signer });
})
```

### Accessing Previous Results
```tsx
.step('step-2', (ctx) => {
    const prevResult = ctx.get('step-1');
    return myInstruction({ previousSig: prevResult?.signature });
})
```

### Atomic Groups (All-or-Nothing)
```tsx
.atomic('swap-group', [
    (ctx) => wrapSolInstruction({ ... }),
    (ctx) => swapInstruction({ ... }),
    (ctx) => unwrapSolInstruction({ ... }),
])
// All 3 execute in single transaction
```

### Transaction Steps (Break Batching)
```tsx
.step('deposit', (ctx) => depositInstruction)
.transaction('verify', async (ctx) => {
    // Custom async operation after deposit confirms
    const accountInfo = await ctx.rpc.getAccountInfo(myAccount).send();
    return {
        signature: ctx.get('deposit')?.signature ?? '',
        verified: accountInfo !== null
    };
})
.step('withdraw', (ctx) => withdrawInstruction)
```

### Lifecycle Hooks
```tsx
const result = await createFlow({ rpc, rpcSubscriptions, signer })
    .step('transfer', (ctx) => instruction)
    .onStepStart((stepName) => {
        console.log(`Starting: ${stepName}`);
        setLoadingStep(stepName);
    })
    .onStepComplete((stepName, result) => {
        console.log(`Completed: ${stepName}, sig: ${result.signature}`);
    })
    .onStepError((stepName, error) => {
        console.error(`Failed: ${stepName}`, error);
    })
    .execute();
```

---

## 6. TransactionBuilder API Reference

### Basic Usage
```tsx
const signature = await new TransactionBuilder({
    rpc,
    priorityFee: 'medium',      // 'low' | 'medium' | 'high' | 'veryHigh' | custom
    computeUnits: 'auto',       // 'auto' | number | { strategy: 'simulate', buffer: 1.1 }
    autoRetry: true,            // Auto-retry on failure
    version: 0,                 // Versioned transaction (for ALTs)
})
    .setFeePayerSigner(signer)
    .addInstruction(instruction)
    .execute({
        rpcSubscriptions,
        commitment: 'confirmed',
    });
```

### Multiple Instructions
```tsx
.addInstruction(instruction1)
.addInstruction(instruction2)
// OR
.addInstructions([instruction1, instruction2, instruction3])
```

### Address Lookup Tables
```tsx
new TransactionBuilder({
    rpc,
    version: 0,  // Required for ALTs
    lookupTableAddresses: [
        address('ALT1...'),
        address('ALT2...'),
    ],
})
```

### Priority Fee Options
```tsx
// Presets
priorityFee: 'low'       // 1,000 microlamports/CU
priorityFee: 'medium'    // 10,000 microlamports/CU
priorityFee: 'high'      // 50,000 microlamports/CU
priorityFee: 'veryHigh'  // 100,000 microlamports/CU

// Fixed
priorityFee: { strategy: 'fixed', microLamports: 25_000 }

// Percentile-based (dynamic)
priorityFee: { strategy: 'percentile', percentile: 75 }
```

### Compute Units Options
```tsx
// Auto-simulate
computeUnits: 'auto'
computeUnits: { strategy: 'simulate', buffer: 1.1 }  // 10% safety buffer

// Fixed
computeUnits: 200_000
```

---

## 7. Execution Strategies

### Flow Strategies
```tsx
createFlow({
    strategy: 'auto',       // Default: batches when possible, falls back to sequential
    strategy: 'batch',      // Always batch (fails if tx too large)
    strategy: 'sequential', // Each step = separate transaction
})
```

### Execution Modes (Advanced)
```tsx
// Standard RPC
.execute({ rpcSubscriptions, execution: 'standard' })

// Jito Bundle (MEV protection)
.execute({
    rpcSubscriptions,
    execution: {
        jito: {
            enabled: true,
            tipLamports: 10_000n,
            blockEngineUrl: 'mainnet',
            mevProtection: true,
        },
    },
})

// TPU Direct (requires @pipeit/fastlane)
.execute({
    rpcSubscriptions,
    execution: {
        tpu: {
            enabled: true,
            fanout: 6,
            apiRoute: '/api/tpu',
        },
    },
})

// Presets
execution: 'economical'  // Jito only
execution: 'fast'        // Jito + parallel RPC
execution: 'ultra'       // Jito + TPU
```

---

## 8. React Patterns & Visual State Tracking

### VisualPipeline Class (from pipeit examples)
```tsx
import { createFlow, type FlowConfig, type FlowStepResult } from '@pipeit/core';

type StepState =
    | { type: 'idle' }
    | { type: 'building' }
    | { type: 'signing' }
    | { type: 'sending' }
    | { type: 'confirmed'; signature: string; cost: number }
    | { type: 'failed'; error: Error };

type FlowFactory = (config: FlowConfig) => TransactionFlow;

class VisualPipeline {
    private stepStates = new Map<string, StepState>();
    private listeners = new Set<() => void>();
    state: 'idle' | 'executing' | 'completed' | 'failed' = 'idle';

    constructor(
        public name: string,
        public flowFactory: FlowFactory,
        public steps: Array<{ name: string; type: 'instruction' | 'transaction' }>
    ) {
        steps.forEach(step => this.stepStates.set(step.name, { type: 'idle' }));
    }

    async execute(params: ExecuteParams) {
        this.state = 'executing';
        this.notifyListeners();

        const flow = this.flowFactory({
            rpc: params.rpc,
            rpcSubscriptions: params.rpcSubscriptions,
            signer: params.signer,
            strategy: params.strategy ?? 'auto',
            commitment: params.commitment ?? 'confirmed',
        });

        flow.onStepStart((name) => this.setStepState(name, { type: 'building' }))
            .onStepComplete((name, result) => {
                this.setStepState(name, {
                    type: 'confirmed',
                    signature: result.signature || '',
                    cost: 0.000005,
                });
            })
            .onStepError((name, error) => {
                this.setStepState(name, { type: 'failed', error });
                this.state = 'failed';
            });

        const results = await flow.execute();
        this.state = 'completed';
        this.notifyListeners();
        return results;
    }

    getStepState(name: string): StepState {
        return this.stepStates.get(name) || { type: 'idle' };
    }

    subscribe(listener: () => void): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    reset(): void {
        this.steps.forEach(step => this.stepStates.set(step.name, { type: 'idle' }));
        this.state = 'idle';
        this.notifyListeners();
    }

    private setStepState(name: string, state: StepState) {
        this.stepStates.set(name, state);
        this.notifyListeners();
    }

    private notifyListeners() {
        this.listeners.forEach(l => l());
    }
}
```

### useSyncExternalStore Pattern
```tsx
import { useSyncExternalStore } from 'react';

function usePipelineState(pipeline: VisualPipeline) {
    return useSyncExternalStore(
        (listener) => pipeline.subscribe(listener),
        () => pipeline.state,
        () => pipeline.state,
    );
}

function useStepState(pipeline: VisualPipeline, stepName: string) {
    return useSyncExternalStore(
        (listener) => pipeline.subscribe(listener),
        () => pipeline.getStepState(stepName),
        () => pipeline.getStepState(stepName),
    );
}
```

---

## 9. Complete Example: Custom Transaction Hook

### Full Implementation with TanStack Query
```tsx
// hooks/use-create-pool.ts
import { createFlow } from '@pipeit/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useKitTransactionSigner, useCluster } from '@solana/connector/react';
import { useConnectorClient } from '@solana/connector';
import { createSolanaRpc, createSolanaRpcSubscriptions } from '@solana/kit';
import { getInitializePoolInstructionAsync } from '@project/amm';
import { address, type Address } from '@solana/kit';
import { toast } from 'sonner';

interface CreatePoolInput {
    tokenAMint: string;
    tokenBMint: string;
}

export function useCreatePool() {
    const { signer, ready } = useKitTransactionSigner();
    const client = useConnectorClient();
    const { cluster } = useCluster();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ tokenAMint, tokenBMint }: CreatePoolInput) => {
            // Validate connection
            if (!signer || !client) {
                throw new Error('Wallet not connected');
            }

            const rpcUrl = client.getRpcUrl();
            if (!rpcUrl) throw new Error('No RPC configured');

            const rpc = createSolanaRpc(rpcUrl);
            const rpcSubscriptions = createSolanaRpcSubscriptions(rpcUrl.replace('http', 'ws'));

            // Execute flow
            const result = await createFlow({
                rpc,
                rpcSubscriptions,
                signer,
                strategy: 'auto',
                commitment: 'confirmed',
            })
                .step('initialize-pool', async (ctx) => {
                    return await getInitializePoolInstructionAsync({
                        signer: ctx.signer,
                        tokenAMint: address(tokenAMint) as Address,
                        tokenBMint: address(tokenBMint) as Address,
                    });
                })
                .onStepStart((name) => {
                    console.log(`[${name}] Starting...`);
                })
                .onStepComplete((name, res) => {
                    console.log(`[${name}] Complete:`, res.signature);
                })
                .onStepError((name, err) => {
                    console.error(`[${name}] Failed:`, err);
                })
                .execute();

            return result.get('initialize-pool')?.signature;
        },
        onSuccess: async (signature) => {
            if (signature) {
                toast.success(`Pool created! Signature: ${signature.slice(0, 8)}...`);
            }
            await queryClient.invalidateQueries({
                queryKey: ['pools', { cluster: cluster?.id }],
            });
        },
        onError: (error) => {
            console.error('Failed to create pool:', error);
            toast.error(`Failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        },
    });
}
```

### Usage in Component
```tsx
import { useKitTransactionSigner } from '@solana/connector/react';

function CreatePoolButton() {
    const { ready } = useKitTransactionSigner();
    const createPool = useCreatePool();

    const handleCreate = () => {
        createPool.mutate({
            tokenAMint: 'So11111111111111111111111111111111111111112',
            tokenBMint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        });
    };

    return (
        <button onClick={handleCreate} disabled={!ready || createPool.isPending}>
            {createPool.isPending ? 'Creating...' : 'Create Pool'}
        </button>
    );
}
```

---

## Key Takeaways

1. **Use `useKitTransactionSigner()`** from `@solana/connector/react` to get a kit-compatible signer for pipeit
2. **Use `useConnectorClient()` + `getRpcUrl()`** to get RPC URL, then create clients with `createSolanaRpc()` and `createSolanaRpcSubscriptions()`
3. **Alternative: `useSolanaClient()`** for direct access to `client.rpc` and `client.rpcSubscriptions`
4. **Pass signer directly to pipeit** - no conversion or adapter needed
5. **Use TanStack Query** for state management and cache invalidation
6. **Lifecycle hooks** enable UI state tracking during execution
7. **Strategy 'auto'** handles batching intelligently for most use cases
8. **Use `useConnector().connected`** to check if wallet is connected before enabling buttons
