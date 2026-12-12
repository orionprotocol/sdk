type TransactionBroadcaster = {
  broadcastTransaction(signedTx: string): Promise<{
    hash: string
    wait(): Promise<{ status: number | null } | null>
  }>
}

/** Broadcast a transaction and resolve only after successful confirmation. */
export default async function broadcastAndConfirmTransaction(
  provider: TransactionBroadcaster,
  signedTx: string,
  operation: 'Deposit' | 'Withdraw',
): Promise<void> {
  const txResponse = await provider.broadcastTransaction(signedTx);
  console.log(`${operation} tx sent: ${txResponse.hash}. Waiting for confirmation...`);
  const receipt = await txResponse.wait();
  if (receipt?.status !== 1) {
    throw new Error(`${operation} tx failed or was not confirmed: ${txResponse.hash}`);
  }
  console.log(`${operation} tx confirmed`);
}
