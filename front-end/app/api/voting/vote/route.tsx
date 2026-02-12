import { NextRequest, NextResponse } from 'next/server';
import {
  Simple7702Account,
  getFunctionSelector,
  createCallData,
  createAndSignEip7702DelegationAuthorization,
  CandidePaymaster,
} from 'abstractionkit';
import { getDelegatorForSession } from '@/lib/identity';
import { hashEmail } from '@/lib/hash';

const electionAddress =
  process.env.NEXT_PUBLIC_ELECTION_CONTRACT_ADDRESS as `0x${string}`;

export async function POST(req: NextRequest) {
  try {
    const { email, nif, candidate } = await req.json();

    // ---------------- Validations ----------------
    if (!email || !nif || candidate === undefined) {
      console.error('[VOTE] Missing parameters', { email, nif, candidate });
      return NextResponse.json({ error: 'Missing parameters' }, { status: 400 });
    }

    // ---------------- Config ----------------
    const chainId = BigInt(process.env.NEXT_PUBLIC_CHAIN_ID!);
    const bundlerUrl = process.env.NEXT_PUBLIC_BUNDLER_URL!;
    const rpcUrl = process.env.NEXT_PUBLIC_JSON_RPC_NODE_PROVIDER!;
    const paymasterUrl = process.env.NEXT_PUBLIC_PAYMASTER_URL!;

    // ---------------- Identity ----------------
    const emailHash = hashEmail(email);
    const delegator = getDelegatorForSession(nif);
    const smartAccount = new Simple7702Account(delegator.address);

    // ---------------- Call data ----------------
    const callData = createCallData(
      getFunctionSelector('vote(bytes32,uint256)'),
      ['bytes32', 'uint256'],
      [emailHash, candidate],
    );

    // ---------------- UserOp ----------------
    const userOp = await smartAccount.createUserOperation(
      [{ to: electionAddress, value: 0n, data: callData }],
      rpcUrl,
      bundlerUrl,
      { eip7702Auth: { chainId } },
    );

    // ---------------- EIP-7702 auth ----------------
    userOp.eip7702Auth = createAndSignEip7702DelegationAuthorization(
      chainId,
      userOp.eip7702Auth.address,
      BigInt(userOp.eip7702Auth.nonce),
      delegator.privateKey,
    );

    // ---------------- Paymaster ----------------
    const paymaster = new CandidePaymaster(paymasterUrl);
    const [sponsored] = await paymaster.createSponsorPaymasterUserOperation(
      userOp,
      bundlerUrl,
    );

    // ---------------- UserOp signature ----------------
    sponsored.signature = smartAccount.signUserOperation(
      sponsored,
      delegator.privateKey,
      chainId,
    );

    // ---------------- Send ----------------
    const receipt = await (await smartAccount.sendUserOperation(sponsored, bundlerUrl)).included();

    if (!receipt.success) {
      console.error('[VOTE] UserOperation failed', receipt);
      throw new Error('UserOperation failed');
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('❌ VOTE ERROR', err);
    return NextResponse.json({ error: 'Failed to submit vote' }, { status: 500 });
  }
}