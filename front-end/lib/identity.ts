import { Wallet, keccak256, solidityPacked } from 'ethers';

export function getDelegatorForSession(nif: string) {
  const master = process.env.DELEGATOR_MASTER_SECRET;
  if (!master) {
    throw new Error('missing_delegator_master_secret');
  }

  // Keep the delegated wallet deterministic per voter so the backend can
  // rebuild the same signer on demand without storing per-user private keys.
  const privateKey = keccak256(
    solidityPacked(['string', 'string'], [master, nif])
  );
  const wallet = new Wallet(privateKey);

  return {
    address: wallet.address,
    privateKey,
    sign: (msg: Uint8Array) => wallet.signMessage(msg),
  };
}
