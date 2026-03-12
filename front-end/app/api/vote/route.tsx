import { NextRequest, NextResponse } from 'next/server';
import {
  Simple7702Account,
  getFunctionSelector,
  createCallData,
  createAndSignEip7702DelegationAuthorization,
  CandidePaymaster,
} from 'abstractionkit';
import { Wallet, keccak256, solidityPacked, toBeArray } from 'ethers';
import { hashNif } from '@/lib/hash';
import { getDelegatorForSession } from '@/lib/identity';
import { requireSession } from '@/lib/session';
import { isAdult } from '@/lib/age';

const electionAddress = process.env.NEXT_PUBLIC_ELECTION_CONTRACT_ADDRESS;

export async function POST(req: NextRequest) {
  try {
    // ---------------- Session ----------------
    const session = await requireSession();

    // ---------------- Age validation ----------------
    const birthDate = new Date(session.user.dataNascimento);
    if (!isAdult(birthDate)) {
      return NextResponse.json(
        { error: 'UNDERAGE' },
        { status: 403 }
      );
    }

    const { candidate } = await req.json();

    if (candidate === undefined || candidate === null) {
      return NextResponse.json(
        { error: 'Missing candidate' },
        { status: 400 }
      );
    }

    let candidateIndex: bigint;
    try {
      candidateIndex = BigInt(candidate);
    } catch {
      return NextResponse.json(
        { error: 'Invalid candidate' },
        { status: 400 }
      );
    }

    const nif = session.user.nif;
    const nifHash = hashNif(nif);

    // ---------------- Config ----------------
    const backendPrivateKey = process.env.WHITELIST_SIGNER_PRIVATE_KEY;
    const chainIdRaw = process.env.NEXT_PUBLIC_CHAIN_ID;
    const bundlerUrl = process.env.NEXT_PUBLIC_BUNDLER_URL;
    const rpcUrl = process.env.NEXT_PUBLIC_JSON_RPC_NODE_PROVIDER;
    const paymasterUrl = process.env.NEXT_PUBLIC_PAYMASTER_URL;

    if (
      !backendPrivateKey ||
      !chainIdRaw ||
      !bundlerUrl ||
      !rpcUrl ||
      !paymasterUrl ||
      !electionAddress
    ) {
      return NextResponse.json(
        { error: 'missing_config' },
        { status: 500 }
      );
    }

    const chainId = BigInt(chainIdRaw);

    // ---------------- Identity ----------------
    const delegator = getDelegatorForSession(nif);
    const smartAccount = new Simple7702Account(delegator.address);

    // ---------------- Backend signature ----------------
    const backendWallet = new Wallet(backendPrivateKey);

    const messageHash = keccak256(
      solidityPacked(['bytes32', 'string'], [nifHash, 'vote'])
    );

    const backendSignature = await backendWallet.signMessage(
      toBeArray(messageHash)
    );

    // ---------------- Call data ----------------
    const callData = createCallData(
      getFunctionSelector('vote(bytes32,uint256,bytes)'),
      ['bytes32', 'uint256', 'bytes'],
      [nifHash, candidateIndex, backendSignature]
    );

    // ---------------- UserOp ----------------
    const userOp = await smartAccount.createUserOperation(
      [
        {
          to: electionAddress as `0x${string}`,
          value: 0n,
          data: callData,
        },
      ],
      rpcUrl,
      bundlerUrl,
      { eip7702Auth: { chainId } }
    );

    userOp.eip7702Auth =
      createAndSignEip7702DelegationAuthorization(
        chainId,
        userOp.eip7702Auth.address,
        BigInt(userOp.eip7702Auth.nonce),
        delegator.privateKey
      );

    // ---------------- Paymaster ----------------
    const paymaster = new CandidePaymaster(paymasterUrl);
    const [sponsored] =
      await paymaster.createSponsorPaymasterUserOperation(
        userOp,
        bundlerUrl
      );

    sponsored.signature = smartAccount.signUserOperation(
      sponsored,
      delegator.privateKey,
      chainId
    );

    const receipt =
      await (await smartAccount.sendUserOperation(
        sponsored,
        bundlerUrl
      )).included();

    if (!receipt.success) {
      throw new Error('UserOperation failed');
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED') {
      return NextResponse.json(
        { error: 'unauthorized' },
        { status: 401 }
      );
    }

    console.error('❌ VOTE ERROR', err);
    return NextResponse.json(
      { error: 'Vote failed' },
      { status: 500 }
    );
  }
}
