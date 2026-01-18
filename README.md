# Anchor AMM Frontend

A modern React/Vite application for a Solana-based AMM (Automated Market Maker) with:

- **Tailwind CSS** and **Shadcn UI** for beautiful, customizable styling
- **[Gill](https://gill.site/)** Solana SDK for seamless blockchain interactions
- **Shadcn [Wallet UI](https://registry.wallet-ui.dev)** components for wallet connectivity
- Anchor-based Solana program for AMM functionality
- **[Codama](https://github.com/codama-idl/codama)** for automatic TypeScript client generation
- Pre-built UI components for program interaction

## Getting Started

### Installation

#### Download the template

```shell
npx create-solana-dapp@latest -t gh:solana-foundation/templates/gill/anchor-amm-frontend
```

#### Install Dependencies

```shell
pnpm install
```

## Apps

### anchor

This is a Solana program written in Rust using the Anchor framework.

#### Commands

You can use any normal anchor commands. Either move to the `anchor` directory and run the `anchor` command or prefix the
command with `pnpm`, eg: `pnpm run anchor`.

#### Sync the program id:

Running this command will create a new keypair in the `anchor/target/deploy` directory and save the address to the
Anchor config file and update the `declare_id!` macro in the `./src/lib.rs` file of the program. This will also update
the constant in the anchor exports TypeScript file.

```shell
pnpm run setup
```

```shell
pnpm run anchor keys sync
```

#### Build the program:

```shell
pnpm run anchor-build
```

#### Start the test validator with the program deployed:

```shell
pnpm run anchor-localnet
```

#### Run the tests

```shell
pnpm run anchor-test
```

#### Deploy to Devnet

```shell
pnpm run anchor deploy --provider.cluster devnet
```

### web

This is a React app that uses the Anchor generated client to interact with the Solana program.

#### Commands

Start the app

```shell
pnpm run dev
```

Build the app

```shell
pnpm run build
```
