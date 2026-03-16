import 'server-only';
import { keccak256, solidityPacked } from 'ethers';

export function hashNif(nif: string): `0x${string}` {
  const pepper =
    process.env.NIF_HASH_PEPPER ??
    process.env.DELEGATOR_MASTER_SECRET;

  if (!pepper) {
    throw new Error('missing_nif_hash_pepper');
  }

  const normalizedNif = nif.trim();
  const pepperHash = keccak256(
    solidityPacked(['string', 'string'], ['nif', pepper])
  );

  return keccak256(
    solidityPacked(['bytes32', 'string'], [pepperHash, normalizedNif])
  ) as `0x${string}`;
}
