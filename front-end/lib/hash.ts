import { keccak256, toBytes } from 'viem';

export function hashEmail(email: string): `0x${string}` {
  return keccak256(toBytes(email));
}