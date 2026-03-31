import { NextRequest, NextResponse } from 'next/server';
import {
  Simple7702Account,
  getFunctionSelector,
  createCallData,
  createAndSignEip7702DelegationAuthorization,
  CandidePaymaster,
} from 'abstractionkit';
import {
  Interface,
  JsonRpcProvider,
  MaxUint256,
  Wallet,
  parseEther,
} from 'ethers';
import { anvil } from 'viem/chains';
import { getDelegatorForSession } from '@/lib/identity';
import { requireSession } from '@/lib/session';
import { isAdult } from '@/lib/age';
import { electionAbi } from '@/app/abi/electionAbi';

const electionAddress = process.env.NEXT_PUBLIC_ELECTION_CONTRACT_ADDRESS;
const BLANK_VOTE_ID = MaxUint256;

export async function POST(req: NextRequest) {
  try {
    // ---------------- Session ----------------
    const session = await requireSession();

    // ---------------- Age validation ----------------
    if (!isAdult(session.user.dataNascimento)) {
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
    const nifHash = session.user.nifHash;

    // ---------------- Config ----------------
    const backendSignerPrivateKey = process.env.BACKEND_SIGNER_PRIVATE_KEY;
    const bundlerUrl = process.env.NEXT_PUBLIC_BUNDLER_URL;
    const rpcUrl = process.env.NEXT_PUBLIC_JSON_RPC_NODE_PROVIDER;
    const paymasterUrl = process.env.NEXT_PUBLIC_PAYMASTER_URL;

    if (!backendSignerPrivateKey || !rpcUrl || !electionAddress) {
      return NextResponse.json(
        { error: 'missing_config' },
        { status: 500 }
      );
    }

    const provider = new JsonRpcProvider(rpcUrl);
    const network = await provider.getNetwork();
    const chainId = network.chainId;
    const typedDataChainId = Number(chainId);
    const contractInterface = new Interface(electionAbi);

    if (!Number.isSafeInteger(typedDataChainId) || typedDataChainId <= 0) {
      return NextResponse.json(
        { error: 'invalid_chain_id' },
        { status: 500 }
      );
    }

    // Read the current vote state up front so obvious rejections happen before
    // we sign payloads, top up gas, or create a UserOperation.
    const [hasVotedRaw, deadlineRaw, candidatesRaw] = await Promise.all([
      provider.call({
        to: electionAddress,
        data: contractInterface.encodeFunctionData('hasVoted', [nifHash]),
      }),
      provider.call({
        to: electionAddress,
        data: contractInterface.encodeFunctionData('deadline'),
      }),
      provider.call({
        to: electionAddress,
        data: contractInterface.encodeFunctionData('getCandidates'),
      }),
    ]);

    const hasAlreadyVoted = contractInterface.decodeFunctionResult(
      'hasVoted',
      hasVotedRaw
    )[0] as boolean;
    const deadline = contractInterface.decodeFunctionResult(
      'deadline',
      deadlineRaw
    )[0] as bigint;
    const candidates = contractInterface.decodeFunctionResult(
      'getCandidates',
      candidatesRaw
    )[0] as { name: string; voteCount: bigint }[];

    if (hasAlreadyVoted) {
      return NextResponse.json(
        { error: 'ALREADY_VOTED' },
        { status: 409 }
      );
    }

    if (BigInt(Math.floor(Date.now() / 1000)) > deadline) {
      return NextResponse.json(
        { error: 'VOTING_ENDED' },
        { status: 409 }
      );
    }

    if (
      candidateIndex < 0n ||
      (candidateIndex !== BLANK_VOTE_ID &&
        candidateIndex >= BigInt(candidates.length))
    ) {
      return NextResponse.json(
        { error: 'INVALID_CANDIDATE' },
        { status: 400 }
      );
    }

    // ---------------- Identity ----------------
    const delegator = getDelegatorForSession(nif);
    const smartAccount = new Simple7702Account(delegator.address);

    // ---------------- Backend signature ----------------
    const backendWallet = new Wallet(backendSignerPrivateKey);
    const authorizationExpiry = BigInt(Math.floor(Date.now() / 1000) + 5 * 60);

    const backendSignature = await backendWallet.signTypedData(
      {
        name: 'Election',
        version: '1',
        chainId: typedDataChainId,
        verifyingContract: electionAddress as `0x${string}`,
      },
      {
        VoteAuthorization: [
          { name: 'nifHash', type: 'bytes32' },
          { name: 'candidateIndex', type: 'uint256' },
          { name: 'voter', type: 'address' },
          { name: 'expiry', type: 'uint256' },
        ],
      },
      {
        nifHash,
        candidateIndex,
        voter: delegator.address,
        expiry: authorizationExpiry,
      }
    );

    // ---------------- Call data ----------------
    const callData = createCallData(
      getFunctionSelector('vote(bytes32,uint256,uint256,bytes)'),
      ['bytes32', 'uint256', 'uint256', 'bytes'],
      [nifHash, candidateIndex, authorizationExpiry, backendSignature]
    );

    // Anvil has no bundler/paymaster setup in local development, so we execute
    // a regular transaction there and reserve the AA flow for other networks.
    const shouldUseDirectMode = chainId === BigInt(anvil.id);

    if (shouldUseDirectMode) {
      const delegatorWallet = new Wallet(delegator.privateKey, provider);
      const fundedBackendWallet = backendWallet.connect(provider);
      const minimumBalance = parseEther('0.001');
      const topUpAmount = parseEther('0.01');
      const delegatorBalance = await provider.getBalance(delegator.address);

      // The delegated voter account is deterministic but may be unfunded, so
      // the backend tops it up on local direct mode before sending the vote.
      if (delegatorBalance < minimumBalance) {
        const topUpTx = await fundedBackendWallet.sendTransaction({
          to: delegator.address,
          value: topUpAmount,
        });

        await topUpTx.wait();
      }

      const tx = await delegatorWallet.sendTransaction({
        to: electionAddress as `0x${string}`,
        data: contractInterface.encodeFunctionData('vote', [
          nifHash,
          candidateIndex,
          authorizationExpiry,
          backendSignature,
        ]),
      });
      const receipt = await tx.wait();

      if (!receipt || receipt.status !== 1) {
        throw new Error('Vote transaction failed');
      }

      return NextResponse.json({ success: true, mode: 'direct' });
    }

    if (!bundlerUrl || !paymasterUrl) {
      return NextResponse.json(
        { error: 'missing_aa_config' },
        { status: 500 }
      );
    }

    // ---------------- UserOp ----------------
    // The UserOperation is created first, then enriched with the EIP-7702
    // delegation auth and finally sponsored by the paymaster.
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
