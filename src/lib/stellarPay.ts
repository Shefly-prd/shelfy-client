// Large: import this lazily, only once a shopper is paying.
import { StellarWalletsKit } from '@creit.tech/stellar-wallets-kit/sdk'
import { AlbedoModule } from '@creit.tech/stellar-wallets-kit/modules/albedo'
import { HanaModule } from '@creit.tech/stellar-wallets-kit/modules/hana'
import { RabetModule } from '@creit.tech/stellar-wallets-kit/modules/rabet'
import { VarialModule } from '@creit.tech/stellar-wallets-kit/modules/varial'
import { xBullModule } from '@creit.tech/stellar-wallets-kit/modules/xbull'
import { closeEvent } from '@creit.tech/stellar-wallets-kit/state'
import type { Networks } from '@creit.tech/stellar-wallets-kit/types'
import { Address, BASE_FEE, Contract, nativeToScVal, rpc, TransactionBuilder } from '@stellar/stellar-sdk'
import type { PaymentRequest } from './api'

/** The order was already paid from this wallet, so it only needs confirming. */
export class AlreadyPaidError extends Error {}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Wallets reject with plain { code, message } objects.
const walletError = (err: unknown, fallback: string) => {
  const message = (err as { message?: unknown } | null)?.message
  return new Error(typeof message === 'string' && message ? message : fallback)
}

/** Closes the wallet list, as its own close button does. */
export const closeWalletList = () => closeEvent.next()

/** Shows the wallet list inside `container`. Returns the chosen wallet's address, or '' if the list was closed. */
export async function connectWallet(request: PaymentRequest, container: HTMLElement): Promise<string> {
  StellarWalletsKit.init({
    network: request.network_passphrase as Networks,
    modules: [new VarialModule(), new xBullModule(), new AlbedoModule(), new RabetModule(), new HanaModule()],
  })
  // The kit misses a close while it is still looking for wallets, so listen from the start.
  let stopListening = () => {}
  const closed = new Promise<string>((resolve) => {
    stopListening = closeEvent.subscribe(() => resolve(''))
  })
  try {
    return await Promise.race([closed, StellarWalletsKit.authModal({ container }).then((r) => r.address)])
  } catch (err) {
    if ((err as { message?: string }).message === 'The user closed the modal.') return ''
    throw walletError(err, 'Unable to connect your wallet.')
  } finally {
    stopListening()
  }
}

/** Builds the payment and checks it would succeed, before anything is signed. */
export async function preparePayment(request: PaymentRequest, payer: string) {
  const server = new rpc.Server(request.rpc_url)
  const where = request.network === 'testnet' ? 'the Stellar test network' : 'Stellar'
  const account = await server.getAccount(payer).catch((err: unknown) => {
    throw new Error(
      /not found/i.test(String((err as Error)?.message))
        ? `This wallet doesn't exist on ${where} yet. Fund it with some XLM first.`
        : "We couldn't reach Stellar. Please try again.",
    )
  })
  const tx = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: request.network_passphrase })
    .addOperation(
      new Contract(request.contract_id).call(
        'pay',
        new Address(payer).toScVal(),
        new Address(request.shop).toScVal(),
        nativeToScVal(request.order_id, { type: 'string' }),
        nativeToScVal(BigInt(request.amount), { type: 'i128' }),
      ),
    )
    .setTimeout(180)
    .build()

  const simulation = await server.simulateTransaction(tx)
  if (rpc.Api.isSimulationError(simulation)) {
    const code = simulation.error.match(/Error\(Contract, #(\d+)\)/)?.[1]
    if (code === '3') throw new AlreadyPaidError('This order is already paid.')
    if (code === '10' || code === '13') throw new Error(`This wallet doesn't have enough USDC on ${where}.`)
    throw new Error("This payment can't go through right now. Please contact the store.")
  }
  return { server, tx: rpc.assembleTransaction(tx, simulation).build() }
}

/** One signature: the contract sends the platform fee and the shop's share together. Returns the transaction hash. */
export async function pay(request: PaymentRequest, payer: string, onSubmitted: (hash: string) => void) {
  const { server, tx } = await preparePayment(request, payer)
  const { signedTxXdr } = await StellarWalletsKit.signTransaction(tx.toXDR(), {
    address: payer,
    networkPassphrase: request.network_passphrase,
  }).catch((err: unknown) => {
    throw walletError(err, "The payment wasn't signed.")
  })
  const signed = TransactionBuilder.fromXDR(signedTxXdr, request.network_passphrase)
  const hash = Array.from(signed.hash(), (byte) => byte.toString(16).padStart(2, '0')).join('')
  onSubmitted(hash) // before sending: if this page closes now, the payment can still be found
  const sent = await server.sendTransaction(signed)
  if (sent.status === 'ERROR' || sent.status === 'TRY_AGAIN_LATER') {
    throw new Error("Stellar didn't accept the payment, so you haven't been charged. Please try again.")
  }
  for (let attempt = 0; attempt < 30; attempt++) {
    await wait(2000)
    const result = await server.getTransaction(hash).catch(() => null)
    if (result?.status === 'SUCCESS') return hash
    if (result?.status === 'FAILED') throw new Error("The payment failed, so you haven't been charged. Please try again.")
  }
  throw new Error('Stellar is taking longer than usual. Wait a minute, then choose "Check payment".')
}
