'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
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
import { redirect } from 'next/navigation';

const electionAddress = process.env.NEXT_PUBLIC_ELECTION_CONTRACT_ADDRESS as `0x${string}`;
const mockBackendPrivateKey =
  '0x3b514c21ae199477ec4dd1c02415ec3d92e396a3c1314d07256639b24920771e'; // Dev only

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
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status === 'unauthenticated') {
      redirect('/');
    }
  }, [status]);

  const email = session?.user?.email;
  const emailHash = email ? hashEmail(email) : null;

  const [hasDeadlinePassed, setHasDeadlinePassed] = useState(false);

  const { data: deadline, refetch: refetchDeadline } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'deadline',
    query: { enabled: true }
  });

  useEffect(() => {
    if (deadline) {
      const now = Date.now();
      const deadlineMs = Number(deadline) * 1000;
      setHasDeadlinePassed(now > deadlineMs);
    }
  }, [deadline]);

  const {
    data: isWhitelisted,
    refetch: refetchIsWhitelisted,
  } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'isEmailWhitelisted',
    args: emailHash ? [emailHash] : undefined,
    query: { enabled: !!emailHash && !hasDeadlinePassed }
  });

  const { data: candidatesData } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'getCandidates',
  });

  const {
    data: hasVoted,
    refetch: refetchHasVoted,
  } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'hasVoted',
    args: emailHash ? [emailHash] : undefined,
    query: { enabled: !!emailHash && !hasDeadlinePassed }
  });

  const candidates = Array.isArray(candidatesData)
    ? (candidatesData as Candidate[])
    : [];

  const BLANK_VOTE_INDEX = MaxUint256;

  useEffect(() => {
    if (!hasDeadlinePassed && email && emailHash && isWhitelisted === false) {
      handleWhitelist();
    }
  }, [email, emailHash, isWhitelisted, hasDeadlinePassed]);

  const mockSignFromBackend = async (emailHash: string, action: string) => {
    const backendWallet = new Wallet(mockBackendPrivateKey);
    const messageHash = keccak256(solidityPacked(['bytes32', 'string'], [emailHash, action]));
    return await backendWallet.signMessage(toBeArray(messageHash));
  };

  const handleWhitelist = async () => {
    if (!email || !emailHash) return;

    setIsPending(true);

    try {
      const chainId = BigInt(process.env.NEXT_PUBLIC_CHAIN_ID!);
      const bundlerUrl = process.env.NEXT_PUBLIC_BUNDLER_URL!;
      const rpcUrl = process.env.NEXT_PUBLIC_JSON_RPC_NODE_PROVIDER!;
      const paymasterUrl = process.env.NEXT_PUBLIC_PAYMASTER_URL!;

      const delegator = Wallet.createRandom();
      const smartAccount = new Simple7702Account(delegator.address);

      const backendSignature = await mockSignFromBackend(emailHash, 'whitelist');

      const functionSelector = getFunctionSelector('addToWhitelist(bytes32,bytes)');
      const callData = createCallData(
        functionSelector,
        ['bytes32', 'bytes'],
        [emailHash, backendSignature]
      );

      const userOp = await smartAccount.createUserOperation(
        [{ to: electionAddress, value: 0n, data: callData }],
        rpcUrl,
        bundlerUrl,
        { eip7702Auth: { chainId } }
      );

      userOp.eip7702Auth = createAndSignEip7702DelegationAuthorization(
        chainId,
        userOp.eip7702Auth.address,
        BigInt(userOp.eip7702Auth.nonce),
        delegator.privateKey
      );

      const paymaster = new CandidePaymaster(paymasterUrl);
      const [sponsoredUserOp] = await paymaster.createSponsorPaymasterUserOperation(userOp, bundlerUrl);

      sponsoredUserOp.signature = smartAccount.signUserOperation(
        sponsoredUserOp,
        delegator.privateKey,
        chainId
      );

      const sendResponse = await smartAccount.sendUserOperation(sponsoredUserOp, bundlerUrl);
      const receipt = await sendResponse.included();
      if (!receipt.success) throw new Error('Falha na transação de whitelist');

      await refetchIsWhitelisted();
    } catch (err: any) {
      setError(`Erro ao tentar entrar na whitelist: ${err.message}`);
    } finally {
      setIsPending(false);
    }
  };

  const handleVote = async () => {
    try {
      const latestDeadline = await refetchDeadline();
      const deadlineMs = Number(latestDeadline.data) * 1000;
      const now = Date.now();
  
      if (now > deadlineMs) {
        setHasDeadlinePassed(true);
        return;
      }
    } catch {
      setError('Erro ao verificar o prazo de votação.');
      return;
    }
  
    if (!email || !emailHash || selectedCandidate === null) {
      setError('Por favor, selecione um candidato e esteja autenticado.');
      return;
    }

    setIsPending(true);
    setError(null);

    try {
      const chainId = BigInt(process.env.NEXT_PUBLIC_CHAIN_ID!);
      const bundlerUrl = process.env.NEXT_PUBLIC_BUNDLER_URL!;
      const rpcUrl = process.env.NEXT_PUBLIC_JSON_RPC_NODE_PROVIDER!;
      const paymasterUrl = process.env.NEXT_PUBLIC_PAYMASTER_URL!;

      const delegator = Wallet.createRandom();
      const smartAccount = new Simple7702Account(delegator.address);

      const functionSelector = getFunctionSelector('vote(bytes32,uint256)');
      const callData = createCallData(
        functionSelector,
        ['bytes32', 'uint256'],
        [emailHash, selectedCandidate.toString()]
      );

      const userOp = await smartAccount.createUserOperation(
        [{ to: electionAddress, value: 0n, data: callData }],
        rpcUrl,
        bundlerUrl,
        { eip7702Auth: { chainId } }
      );

      userOp.eip7702Auth = createAndSignEip7702DelegationAuthorization(
        chainId,
        userOp.eip7702Auth.address,
        BigInt(userOp.eip7702Auth.nonce),
        delegator.privateKey
      );

      const paymaster = new CandidePaymaster(paymasterUrl);
      const [sponsoredUserOp] = await paymaster.createSponsorPaymasterUserOperation(userOp, bundlerUrl);

      sponsoredUserOp.signature = smartAccount.signUserOperation(
        sponsoredUserOp,
        delegator.privateKey,
        chainId
      );

      const sendResponse = await smartAccount.sendUserOperation(sponsoredUserOp, bundlerUrl);
      const receipt = await sendResponse.included();

      if (!receipt.success) throw new Error('Falha na transação de voto');

      await refetchHasVoted?.();
      setHasJustVoted(true);
    } catch (err: any) {
      setError(err.message || 'Erro ao tentar votar');
    } finally {
      setIsPending(false);
    }
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F2F0EC] px-4">
        <p className="text-center text-red-600 text-lg font-semibold max-w-md">{error}</p>
      </div>
    );
  }

  if (hasDeadlinePassed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F2F0EC] px-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-700">⏰ As votações estão encerradas.</h2>
          <p className="text-gray-600 mt-2">Obrigado pela sua visita.</p>
        </div>
      </div>
    );
  }

  if (
    !emailHash ||
    isWhitelisted === undefined ||
    (email && isWhitelisted === false && !isPending)
  ) {
    return <Loading message="A verificar elegibilidade..." />;
  }

  if (isPending) {
    if (isWhitelisted === false) {
      return <Loading message="A registar na whitelist..." />;
    }
    return <Loading message="A submeter o seu voto..." />;
  }

  return (
    <div className="min-h-screen bg-[#F2F0EC] py-10 px-4 sm:px-10">
      <div className="max-w-4xl mx-auto space-y-10">
        <h1 className="text-4xl font-bold text-center text-green-800">🇵🇹 Votação Nacional</h1>

        <main className="bg-white p-8 rounded-2xl shadow-lg border border-gray-200 space-y-8">
          {hasJustVoted ? (
            <div className="text-center">
              <h2 className="text-2xl font-semibold text-green-600">✅ Voto Submetido!</h2>
              <p className="text-gray-700 mt-2">Obrigado por participar nas eleições.</p>
            </div>
          ) : hasVoted ? (
            <p className="text-lg text-green-700 font-semibold text-center">Já votou. Obrigado!</p>
          ) : (
            <>
              <div>
                <h2 className="text-2xl font-semibold text-center text-red-700 mb-6">
                  Selecione o Seu Candidato
                </h2>
                <ul className="grid sm:grid-cols-2 gap-6 mb-8">
                  {candidates.map((c, idx) => (
                    <li
                      key={idx}
                      onClick={() => setSelectedCandidate(BigInt(idx))}
                      className={`cursor-pointer p-4 rounded-xl shadow-md border hover:shadow-lg transition-all duration-300 ${
                        selectedCandidate === BigInt(idx)
                          ? 'border-green-700 bg-green-100'
                          : 'bg-white border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <img
                          src={c.imageURL}
                          alt={c.name}
                          className="max-w-[64px] max-h-[64px] object-contain"
                        />

                        <div>
                          <h3 className="text-lg font-bold text-gray-800">{c.name}</h3>
                          <p className="text-sm text-gray-600">
                            {c.voteCount.toString()} {c.voteCount === 1n ? 'voto' : 'votos'}
                          </p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => setSelectedCandidate(BLANK_VOTE_INDEX)}
                  className={`cursor-pointer mt-2 w-full py-2 rounded-md font-medium text-gray-600 border border-gray-300 hover:bg-gray-100 transition-colors ${
                    selectedCandidate === BLANK_VOTE_INDEX ? 'border-green-700 bg-green-100' : 'bg-white border-gray-300'
                  }`}
                  disabled={isPending}
                >
                  Votar em Branco
                </button>
              </div>

              <div className="text-center">
                <button
                  onClick={handleVote}
                  disabled={isPending || selectedCandidate === null}
                  className="bg-green-700 hover:bg-green-800 text-white font-semibold cursor-pointer px-8 py-3 rounded-lg shadow-md transition-all duration-300 disabled:opacity-50"
                >
                  Submeter Voto
                </button>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
