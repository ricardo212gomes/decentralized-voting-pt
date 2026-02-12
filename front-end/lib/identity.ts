import { Wallet, keccak256, solidityPacked } from 'ethers';

export function getDelegatorForSession(nif: string) {
  const master = process.env.DELEGATOR_MASTER_SECRET!;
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