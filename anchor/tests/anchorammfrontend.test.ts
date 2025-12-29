import {
  Blockhash,
  createSolanaClient,
  createTransaction,
  generateKeyPairSigner,
  Instruction,
  isSolanaError,
  KeyPairSigner,
  signTransactionMessageWithSigners,
} from 'gill'
import {
  fetchAnchorammfrontend,
  getCloseInstruction,
  getDecrementInstruction,
  getIncrementInstruction,
  getInitializeInstruction,
  getSetInstruction,
} from '../src'
import { loadKeypairSignerFromFile } from 'gill/node'

const { rpc, sendAndConfirmTransaction } = createSolanaClient({ urlOrMoniker: process.env.ANCHOR_PROVIDER_URL! })

describe('anchorammfrontend', () => {
  let payer: KeyPairSigner
  let anchorammfrontend: KeyPairSigner

  beforeAll(async () => {
    anchorammfrontend = await generateKeyPairSigner()
    payer = await loadKeypairSignerFromFile(process.env.ANCHOR_WALLET!)
  })

  it('Initialize Anchorammfrontend', async () => {
    // ARRANGE
    expect.assertions(1)
    const ix = getInitializeInstruction({ payer: payer, anchorammfrontend: anchorammfrontend })

    // ACT
    await sendAndConfirm({ ix, payer })

    // ASSER
    const currentAnchorammfrontend = await fetchAnchorammfrontend(rpc, anchorammfrontend.address)
    expect(currentAnchorammfrontend.data.count).toEqual(0)
  })

  it('Increment Anchorammfrontend', async () => {
    // ARRANGE
    expect.assertions(1)
    const ix = getIncrementInstruction({
      anchorammfrontend: anchorammfrontend.address,
    })

    // ACT
    await sendAndConfirm({ ix, payer })

    // ASSERT
    const currentCount = await fetchAnchorammfrontend(rpc, anchorammfrontend.address)
    expect(currentCount.data.count).toEqual(1)
  })

  it('Increment Anchorammfrontend Again', async () => {
    // ARRANGE
    expect.assertions(1)
    const ix = getIncrementInstruction({ anchorammfrontend: anchorammfrontend.address })

    // ACT
    await sendAndConfirm({ ix, payer })

    // ASSERT
    const currentCount = await fetchAnchorammfrontend(rpc, anchorammfrontend.address)
    expect(currentCount.data.count).toEqual(2)
  })

  it('Decrement Anchorammfrontend', async () => {
    // ARRANGE
    expect.assertions(1)
    const ix = getDecrementInstruction({
      anchorammfrontend: anchorammfrontend.address,
    })

    // ACT
    await sendAndConfirm({ ix, payer })

    // ASSERT
    const currentCount = await fetchAnchorammfrontend(rpc, anchorammfrontend.address)
    expect(currentCount.data.count).toEqual(1)
  })

  it('Set anchorammfrontend value', async () => {
    // ARRANGE
    expect.assertions(1)
    const ix = getSetInstruction({ anchorammfrontend: anchorammfrontend.address, value: 42 })

    // ACT
    await sendAndConfirm({ ix, payer })

    // ASSERT
    const currentCount = await fetchAnchorammfrontend(rpc, anchorammfrontend.address)
    expect(currentCount.data.count).toEqual(42)
  })

  it('Set close the anchorammfrontend account', async () => {
    // ARRANGE
    expect.assertions(1)
    const ix = getCloseInstruction({
      payer: payer,
      anchorammfrontend: anchorammfrontend.address,
    })

    // ACT
    await sendAndConfirm({ ix, payer })

    // ASSERT
    try {
      await fetchAnchorammfrontend(rpc, anchorammfrontend.address)
    } catch (e) {
      if (!isSolanaError(e)) {
        throw new Error(`Unexpected error: ${e}`)
      }
      expect(e.message).toEqual(`Account not found at address: ${anchorammfrontend.address}`)
    }
  })
})

// Helper function to keep the tests DRY
let latestBlockhash: Awaited<ReturnType<typeof getLatestBlockhash>> | undefined
async function getLatestBlockhash(): Promise<Readonly<{ blockhash: Blockhash; lastValidBlockHeight: bigint }>> {
  if (latestBlockhash) {
    return latestBlockhash
  }
  return await rpc
    .getLatestBlockhash()
    .send()
    .then(({ value }) => value)
}
async function sendAndConfirm({ ix, payer }: { ix: Instruction; payer: KeyPairSigner }) {
  const tx = createTransaction({
    feePayer: payer,
    instructions: [ix],
    version: 'legacy',
    latestBlockhash: await getLatestBlockhash(),
  })
  const signedTransaction = await signTransactionMessageWithSigners(tx)
  return await sendAndConfirmTransaction(signedTransaction)
}
