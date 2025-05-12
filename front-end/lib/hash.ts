import { keccak256, toUtf8Bytes } from "ethers";

export const hashEmail = (email: string): `0x${string}` => {
  return keccak256(toUtf8Bytes(email.toLowerCase())) as `0x${string}`;
};
