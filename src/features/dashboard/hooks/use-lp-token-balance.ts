import { useMemo } from 'react'
import { useTokenAccounts } from './use-token-accounts'
import { getProgramDerivedAddress, getAddressEncoder, getBytesEncoder, address, type Address } from '@solana/kit'
import { ANCHOR_AMM_PROGRAM_ADDRESS } from '@project/amm'
import { useQuery } from '@tanstack/react-query'
import { useSolanaClient } from '@solana/connector/react'

// "lp_token_mint" as bytes - same as used in the program
const LP_TOKEN_MINT_SEED = new Uint8Array([
  108, 112, 95, 116, 111, 107, 101, 110, 95, 109, 105, 110, 116
])

// Derive LP token mint PDA from token mints
async function deriveLpTokenMint(tokenAMint: string, tokenBMint: string): Promise<string> {
  const [pda] = await getProgramDerivedAddress({
    programAddress: ANCHOR_AMM_PROGRAM_ADDRESS,
    seeds: [
      getBytesEncoder().encode(LP_TOKEN_MINT_SEED),
      getAddressEncoder().encode(tokenAMint as Address),
      getAddressEncoder().encode(tokenBMint as Address),
    ],
  })
  return pda
}

export function useLpTokenBalance(tokenAMint: string | null, tokenBMint: string | null) {
  const { accounts: tokenAccounts, isLoading } = useTokenAccounts()
  const { client } = useSolanaClient()

  // Derive LP mint address
  const { data: lpMintAddress } = useQuery({
    queryKey: ['lp-mint', tokenAMint, tokenBMint],
    queryFn: () => deriveLpTokenMint(tokenAMint!, tokenBMint!),
    enabled: !!tokenAMint && !!tokenBMint,
  })

  // Fetch LP token total supply from the mint account
  const { data: totalSupplyData } = useQuery({
    queryKey: ['lp-supply', lpMintAddress],
    queryFn: async () => {
      if (!client || !lpMintAddress) return null
      const mintInfo = await client.rpc.getAccountInfo(
        address(lpMintAddress),
        { encoding: 'jsonParsed' }
      ).send()

      if (mintInfo.value?.data && 'parsed' in mintInfo.value.data) {
        const parsed = mintInfo.value.data.parsed as { type: string; info?: { supply: string; decimals: number } }
        if (parsed.type === 'mint' && parsed.info) {
          return {
            supply: BigInt(parsed.info.supply),
            decimals: parsed.info.decimals,
          }
        }
      }
      return null
    },
    enabled: !!client && !!lpMintAddress,
    staleTime: 30_000,
  })

  // Find LP token in user's accounts
  const lpTokenAccount = useMemo(() => {
    if (!lpMintAddress || !tokenAccounts.length) return null
    return tokenAccounts.find(a => a.mint === lpMintAddress)
  }, [lpMintAddress, tokenAccounts])

  const decimals = totalSupplyData?.decimals ?? lpTokenAccount?.decimals ?? 9
  const totalSupply = totalSupplyData?.supply ?? BigInt(0)
  const totalSupplyUi = Number(totalSupply) / Math.pow(10, decimals)

  return {
    lpMintAddress,
    balance: lpTokenAccount?.balance ?? BigInt(0),
    uiBalance: lpTokenAccount?.uiBalance ?? 0,
    decimals,
    totalSupply,
    totalSupplyUi,
    isLoading,
    hasLpTokens: (lpTokenAccount?.uiBalance ?? 0) > 0,
  }
}
