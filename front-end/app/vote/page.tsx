'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Simple7702Account,
  getFunctionSelector,
  createCallData,
  createAndSignEip7702DelegationAuthorization,
  CandidePaymaster,
} from 'abstractionkit';
import { Wallet, keccak256, solidityPacked, toBeArray, MaxUint256 } from 'ethers';
import { hashEmail } from '@/lib/hash';
import { useReadContract } from 'wagmi';
import { electionAbi } from '../abi/electionAbi';
import Loading from '@/components/Loading';

const electionAddress =
  process.env.NEXT_PUBLIC_ELECTION_CONTRACT_ADDRESS as `0x${string}`;

const mockBackendPrivateKey =
  '0x3b514c21ae199477ec4dd1c02415ec3d92e396a3c1314d07256639b24920771e';

interface Candidate {
  name: string;
  voteCount: bigint;
  proposal: string;
  imageURL: string;
}

export default function Vote() {
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [hasJustVoted, setHasJustVoted] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState<bigint | null>(null);

  const email = 'test@example.com';
  const emailHash = email ? hashEmail(email) : null;

  /* ───────────────────────── DEADLINE ───────────────────────── */

  const { data: deadline } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'votingDeadline',
  }) as { data?: bigint };

  if (!deadline) {
    return <Loading message="A carregar dados da eleição..." />;
  }

  const now = Date.now();
  const deadlineMs = Number(deadline) * 1000;
  const hasDeadlinePassed = now > deadlineMs;

  if (hasDeadlinePassed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F2F0EC]">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-700">
            ⏰ As votações estão encerradas.
          </h2>
          <p className="text-gray-600 mt-2">Obrigado pela sua visita.</p>
        </div>
      </div>
    );
  }

  /* ──────────────────────── READS ──────────────────────── */

  const { data: isWhitelisted, refetch: refetchIsWhitelisted } =
    useReadContract({
      address: electionAddress,
      abi: electionAbi,
      functionName: 'isEmailWhitelisted',
      args: emailHash ? [emailHash] : undefined,
      query: { enabled: !!emailHash },
    });

  const { data: hasVoted, refetch: refetchHasVoted } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'hasVoted',
    args: emailHash ? [emailHash] : undefined,
    query: { enabled: !!emailHash },
  });

  const { data: candidatesData } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'getCandidates',
  });

  const candidates = Array.isArray(candidatesData)
    ? (candidatesData as Candidate[])
    : [];

  /* ───────────────────── WHITELIST (once) ───────────────────── */

  const whitelistTriggered = useRef(false);

  useEffect(() => {
    if (
      whitelistTriggered.current ||
      !emailHash ||
      isWhitelisted !== false
    ) {
      return;
    }

    whitelistTriggered.current = true;
    handleWhitelist();
  }, [emailHash, isWhitelisted]);

  /* ───────────────────────── ACTIONS ───────────────────────── */

  const mockSignFromBackend = async (emailHash: string, action: string) => {
    const backendWallet = new Wallet(mockBackendPrivateKey);
    const messageHash = keccak256(
      solidityPacked(['bytes32', 'string'], [emailHash, action]),
    );
    return backendWallet.signMessage(toBeArray(messageHash));
  };

  const handleWhitelist = async () => {
    setIsPending(true);
    try {
      const chainId = BigInt(process.env.NEXT_PUBLIC_CHAIN_ID!);
      const bundlerUrl = process.env.NEXT_PUBLIC_BUNDLER_URL!;
      const rpcUrl = process.env.NEXT_PUBLIC_JSON_RPC_NODE_PROVIDER!;
      const paymasterUrl = process.env.NEXT_PUBLIC_PAYMASTER_URL!;

      const delegator = Wallet.createRandom();
      const smartAccount = new Simple7702Account(delegator.address);

      const backendSignature = await mockSignFromBackend(
        emailHash!,
        'whitelist',
      );

      const callData = createCallData(
        getFunctionSelector('addToWhitelist(bytes32,bytes)'),
        ['bytes32', 'bytes'],
        [emailHash!, backendSignature],
      );

      const userOp = await smartAccount.createUserOperation(
        [{ to: electionAddress, value: 0n, data: callData }],
        rpcUrl,
        bundlerUrl,
        { eip7702Auth: { chainId } },
      );

      userOp.eip7702Auth =
        createAndSignEip7702DelegationAuthorization(
          chainId,
          userOp.eip7702Auth.address,
          BigInt(userOp.eip7702Auth.nonce),
          delegator.privateKey,
        );

      const paymaster = new CandidePaymaster(paymasterUrl);
      const [sponsored] =
        await paymaster.createSponsorPaymasterUserOperation(
          userOp,
          bundlerUrl,
        );

      sponsored.signature = smartAccount.signUserOperation(
        sponsored,
        delegator.privateKey,
        chainId,
      );

      const receipt = await (
        await smartAccount.sendUserOperation(sponsored, bundlerUrl)
      ).included();

      if (!receipt.success) {
        throw new Error('Falha na whitelist');
      }

      await refetchIsWhitelisted();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setIsPending(false);
    }
  };

  const handleVote = async () => {
    if (!emailHash || selectedCandidate === null) return;

    setIsPending(true);
    try {
      const chainId = BigInt(process.env.NEXT_PUBLIC_CHAIN_ID!);
      const bundlerUrl = process.env.NEXT_PUBLIC_BUNDLER_URL!;
      const rpcUrl = process.env.NEXT_PUBLIC_JSON_RPC_NODE_PROVIDER!;
      const paymasterUrl = process.env.NEXT_PUBLIC_PAYMASTER_URL!;

      const delegator = Wallet.createRandom();
      const smartAccount = new Simple7702Account(delegator.address);

      const callData = createCallData(
        getFunctionSelector('vote(bytes32,uint256)'),
        ['bytes32', 'uint256'],
        [emailHash, selectedCandidate.toString()],
      );

      const userOp = await smartAccount.createUserOperation(
        [{ to: electionAddress, value: 0n, data: callData }],
        rpcUrl,
        bundlerUrl,
        { eip7702Auth: { chainId } },
      );

      userOp.eip7702Auth =
        createAndSignEip7702DelegationAuthorization(
          chainId,
          userOp.eip7702Auth.address,
          BigInt(userOp.eip7702Auth.nonce),
          delegator.privateKey,
        );

      const paymaster = new CandidePaymaster(paymasterUrl);
      const [sponsored] =
        await paymaster.createSponsorPaymasterUserOperation(
          userOp,
          bundlerUrl,
        );

      sponsored.signature = smartAccount.signUserOperation(
        sponsored,
        delegator.privateKey,
        chainId,
      );

      const receipt = await (
        await smartAccount.sendUserOperation(sponsored, bundlerUrl)
      ).included();

      if (!receipt.success) throw new Error('Falha no voto');

      await refetchHasVoted();
      setHasJustVoted(true);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setIsPending(false);
    }
  };

  /* ───────────────────────── UI ───────────────────────── */

  if (!emailHash || isWhitelisted === undefined) {
    return <Loading message="A verificar elegibilidade..." />;
  }

  if (isPending) {
    return (
      <Loading
        message={
          isWhitelisted ? 'A submeter voto…' : 'A registar na whitelist…'
        }
      />
    );
  }

  if (hasJustVoted || hasVoted) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Obrigado por votar.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F2F0EC] p-10">
      <h1 className="text-3xl font-bold text-center mb-6">
        🇵🇹 Votação Nacional
      </h1>

      <ul className="grid grid-cols-2 gap-6">
        {candidates.map((c, i) => (
          <li
            key={i}
            onClick={() => setSelectedCandidate(BigInt(i))}
            className="cursor-pointer p-4 border rounded"
          >
            {c.name}
          </li>
        ))}
      </ul>

      <button
        onClick={handleVote}
        disabled={selectedCandidate === null}
        className="mt-6 bg-green-700 text-white px-6 py-3 rounded"
      >
        Submeter voto
      </button>
    </div>
  );
}
