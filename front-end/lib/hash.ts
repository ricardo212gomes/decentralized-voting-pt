import { keccak256, toBytes } from 'viem';

export function hashNif(nif: string): `0x${string}` {
  return keccak256(toBytes(nif));
}