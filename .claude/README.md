# Claude Project Context: Anchor AMM Frontend

## Project Overview

This is a production-ready Solana DeFi application combining an on-chain AMM (Automated Market Maker) program with a modern React frontend. The project demonstrates full-stack Solana development with TypeScript.

## Architecture

### Frontend Stack
- **React 19** with **Vite** for fast development and optimized builds
- **TypeScript** for type safety across the entire codebase
- **Tailwind CSS** + **Shadcn UI** for design system
- **Gill SDK** for Solana blockchain interactions
- **Wallet UI** components for wallet connectivity (Phantom, Solflare, etc.)

### Backend (Solana Program)
- **Anchor Framework** for Solana smart contract development (Rust)
- **Codama** for automatic TypeScript client generation from IDL
- Located in `./anchor` directory

## Key Directories

```
.
├── anchor/              # Solana program (Rust/Anchor)
│   ├── programs/        # Program source code
│   ├── tests/           # Integration tests
│   └── target/          # Build artifacts (gitignored)
├── src/                 # React application
│   ├── components/      # UI components
│   │   └── ui/          # Shadcn UI components
│   ├── lib/             # Utilities and helpers
│   └── hooks/           # React hooks
└── public/              # Static assets
```

## Development Workflow

### Working with the Anchor Program

1. **Setup**: `npm run setup` - Generates keypair and syncs program ID
2. **Build**: `npm run anchor-build` - Compiles the Rust program
3. **Test**: `npm run anchor-test` - Runs program tests
4. **Local Validator**: `npm run anchor-localnet` - Starts local test validator
5. **Deploy**: `npm run anchor deploy --provider.cluster devnet`

### Frontend Development

1. **Development Server**: `npm run dev` - Starts Vite dev server
2. **Build**: `npm run build` - Production build
3. **Preview**: `npm run preview` - Preview production build

## Code Style & Conventions

### TypeScript
- Strict type checking enabled
- Prefer explicit types for function signatures
- Use type inference for local variables when clear

### React
- Functional components with hooks
- Custom hooks in `src/hooks/`
- Component composition over prop drilling

### Styling
- Tailwind utility classes for styling
- CSS variables for theming (see `globals.css`)
- Shadcn UI components for consistent design
- **Follow creative, distinctive aesthetics** - avoid generic designs

## Important Files

- `vite.config.ts` - Vite configuration
- `tailwind.config.ts` - Tailwind configuration
- `components.json` - Shadcn UI configuration
- `tsconfig.json` - TypeScript configuration
- `anchor/Anchor.toml` - Anchor configuration
- `anchor/programs/anchor-amm-frontend/src/lib.rs` - Main program file

## Solana-Specific Considerations

- **Wallet Connection**: Use the Wallet UI components for consistent UX
- **Transaction Signing**: All transactions require user approval via wallet
- **Network Selection**: Support devnet, testnet, and mainnet-beta
- **RPC Endpoints**: Configure via environment variables
- **Program IDs**: Synced between Anchor config and frontend constants

## Design Philosophy

This project emphasizes:
- **User Experience**: Smooth, intuitive interactions with clear feedback
- **Performance**: Optimized builds, lazy loading, efficient re-renders
- **Design Quality**: Beautiful, distinctive interfaces that avoid generic "AI slop" aesthetics
- **Type Safety**: Comprehensive TypeScript coverage
- **Maintainability**: Clear separation of concerns, reusable components

## Common Tasks for Claude

### Adding UI Components
- Use Shadcn CLI: `npx shadcn@latest add <component>`
- Customize in `src/components/ui/`
- Follow the existing design system

### Modifying the Anchor Program
1. Edit `anchor/programs/anchor-amm-frontend/src/lib.rs`
2. Build: `npm run anchor-build`
3. Run tests: `npm run anchor-test`
4. Regenerate client if IDL changes

### Styling Guidelines
- Use creative, distinctive aesthetics
- Avoid generic fonts (Inter, Roboto, Arial)
- Commit to cohesive color themes with CSS variables
- Add meaningful animations for delight
- Create atmospheric backgrounds, not flat colors
- Reference `./claude/skills.md` for detailed design guidance

## Testing Strategy

- **Unit Tests**: For utility functions and hooks
- **Integration Tests**: For Anchor program in `anchor/tests/`
- **E2E Testing**: Consider Playwright for critical user flows
- **Type Checking**: `npm run tsc` for TypeScript validation

## Deployment

### Frontend
- Build: `npm run build`
- Deploy to Vercel, Netlify, or similar
- Configure environment variables for RPC endpoints

### Anchor Program
- Deploy to devnet: `npm run anchor deploy --provider.cluster devnet`
- Upgrade authority management required for mainnet
- Verify program ID is updated in frontend code

## Notes

- Build artifacts in `anchor/target/` are gitignored
- The frontend automatically connects to the deployed program using the synced program ID
- Wallet integration handles multiple wallet types automatically
- Use the shadcn MCP server for component discovery and installation
