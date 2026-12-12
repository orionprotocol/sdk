import broadcastAndConfirmTransaction from '../Unit/Exchange/broadcastAndConfirmTransaction.js';

describe.each(['Deposit', 'Withdraw'] as const)('%s transaction confirmation', (operation) => {
  const hash = '0x1234';

  test('preserves the original broadcast error', async () => {
    const error = new Error('RPC unavailable');
    const provider = { broadcastTransaction: jest.fn().mockRejectedValue(error) };
    await expect(broadcastAndConfirmTransaction(provider, 'signed', operation)).rejects.toBe(error);
    expect(provider.broadcastTransaction).toHaveBeenCalledWith('signed');
  });

  test('preserves the original confirmation error', async () => {
    const error = Object.assign(new Error('transaction reverted'), { transactionHash: hash });
    const wait = jest.fn().mockRejectedValue(error);
    const provider = { broadcastTransaction: jest.fn().mockResolvedValue({ hash, wait }) };
    await expect(broadcastAndConfirmTransaction(provider, 'signed', operation)).rejects.toBe(error);
  });

  test.each([null, { status: 0 }, { status: null }])('rejects unsuccessful receipt %p', async (receipt) => {
    const wait = jest.fn().mockResolvedValue(receipt);
    const provider = { broadcastTransaction: jest.fn().mockResolvedValue({ hash, wait }) };
    await expect(broadcastAndConfirmTransaction(provider, 'signed', operation)).rejects.toThrow(hash);
  });

  test('resolves only for a successful receipt', async () => {
    const wait = jest.fn().mockResolvedValue({ status: 1 });
    const provider = { broadcastTransaction: jest.fn().mockResolvedValue({ hash, wait }) };
    await expect(broadcastAndConfirmTransaction(provider, 'signed', operation)).resolves.toBeUndefined();
    expect(wait).toHaveBeenCalledTimes(1);
  });
});
