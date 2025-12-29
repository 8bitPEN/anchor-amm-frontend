// Here we export some useful types and functions for interacting with the Anchor program.
import { Account, getBase58Decoder, SolanaClient } from 'gill'
import { getProgramAccountsDecoded } from './helpers/get-program-accounts-decoded'
import { Anchorammfrontend, ANCHORAMMFRONTEND_DISCRIMINATOR, ANCHORAMMFRONTEND_PROGRAM_ADDRESS, getAnchorammfrontendDecoder } from './client/js'
import AnchorammfrontendIDL from '../target/idl/anchorammfrontend.json'

export type AnchorammfrontendAccount = Account<Anchorammfrontend, string>

// Re-export the generated IDL and type
export { AnchorammfrontendIDL }

export * from './client/js'

export function getAnchorammfrontendProgramAccounts(rpc: SolanaClient['rpc']) {
  return getProgramAccountsDecoded(rpc, {
    decoder: getAnchorammfrontendDecoder(),
    filter: getBase58Decoder().decode(ANCHORAMMFRONTEND_DISCRIMINATOR),
    programAddress: ANCHORAMMFRONTEND_PROGRAM_ADDRESS,
  })
}
