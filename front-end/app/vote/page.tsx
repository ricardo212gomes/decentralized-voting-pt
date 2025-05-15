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
import { Wallet, keccak256, solidityPacked, toBeArray } from 'ethers';
import { hashEmail } from '@/lib/hash';
import { useReadContract } from 'wagmi';
import { electionAbi } from '../abi/electionAbi';
import Loading from '@/components/Loading';

const electionAddress = '0x6C0076FcA5E6802206606662Bc3C6810CF419A64';
const mockBackendPrivateKey = '0x3b514c21ae199477ec4dd1c02415ec3d92e396a3c1314d07256639b24920771e'; // For dev only

export default function Home() {
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const { data: session } = useSession();
  const email = session?.user?.email;
  const emailHash = email ? hashEmail(email) : null;
  const [hasJustVoted, setHasJustVoted] = useState(false);

  const { data: isWhitelisted, refetch: refetchIsWhitelisted } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'isEmailWhitelisted',
    args: emailHash ? [emailHash] : undefined,
    query: {
      enabled: !!emailHash,
    },
  });

  const { data: participants } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'getParticipants',
  });

  const [selectedParticipant, setSelectedParticipant] = useState<number | null>(null);

  const { data: hasVoted, refetch: refetchHasVoted } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'hasVoted',
    args: emailHash ? [emailHash] : undefined,
    query: {
      enabled: !!emailHash,
    },
  });

  useEffect(() => {
    if (email && emailHash && isWhitelisted === false) {
      handleWhitelist();
    }
  }, [email, emailHash, isWhitelisted]);

  const mockSignFromBackend = async (emailHash: string, action: string) => {
    try {
      const backendWallet = new Wallet(mockBackendPrivateKey);
      const messageHash = keccak256(solidityPacked(['bytes32', 'string'], [emailHash, action]));
      return await backendWallet.signMessage(toBeArray(messageHash));
    } catch (err) {
      throw new Error('Falha na assinatura do backend');
    }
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
      const callData = createCallData(functionSelector, ['bytes32', 'bytes'], [emailHash, backendSignature]);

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
      const [sponsoredUserOp] = await paymaster.createSponsorPaymasterUserOperation(
        userOp,
        bundlerUrl
      );

      sponsoredUserOp.signature = smartAccount.signUserOperation(
        sponsoredUserOp,
        delegator.privateKey,
        chainId
      );

      const sendResponse = await smartAccount.sendUserOperation(sponsoredUserOp, bundlerUrl);
      const receipt = await sendResponse.included();
      if (!receipt.success) throw new Error("Falha na transação de whitelist");

      await refetchIsWhitelisted();
      console.log("Whitelist efetuada com sucesso:", receipt.receipt.transactionHash);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Ocorreu um erro durante o processo de whitelist');
    } finally {
      setIsPending(false);
    }
  };

  const handleVote = async () => {
    if (!email || !emailHash || selectedParticipant === null) {
      setError("Por favor, selecione um candidato e certifique-se que está autenticado.");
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
        [emailHash, selectedParticipant]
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
  
      if (receipt.success) {
        await refetchHasVoted?.();
        setHasJustVoted(true);
        console.log('Voto submetido com sucesso:', receipt.receipt.transactionHash);
      } else {
        setError('Falha na operação de voto');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Ocorreu um erro durante a votação');
    } finally {
      setIsPending(false);
    }
  };

  if (isWhitelisted === undefined || hasVoted === undefined || isPending === undefined) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-200 animate-fade-in">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-300 border-t-transparent mx-auto" />
          <p className="text-gray-600 text-lg font-medium">A verificar elegibilidade...</p>
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gray-200 py-10 px-4 sm:px-10">
      <div className="max-w-3xl mx-auto space-y-10">
        {/* Title */}
        <h1 className="text-4xl font-bold text-center text-gray-800">Votação Eleitoral</h1>
  
        {/* Whitelist or Voting Process */}
        <main className="bg-white p-8 rounded-2xl shadow-lg border border-gray-300 space-y-8">
          {/* Whitelist Status */}
          {isWhitelisted === false ? (
            isPending ? (
              <Loading message="A registar na whitelist..." />
            ) : (
              <p className="text-lg text-red-500 text-center">
                Não está na whitelist. Algo correu mal. Por favor, actualize a página ou tente novamente.
              </p>
            )
          ) : hasJustVoted ? (
            <div className="text-center">
              <h2 className="text-2xl font-semibold text-green-600">✅ Voto Submetido!</h2>
              <p className="text-gray-700 mt-4">Obrigado por participar na eleição.</p>
            </div>
          ) : hasVoted ? (
            <p className="text-lg text-green-600 font-semibold text-center">Já votou. Obrigado!</p>
          ) : isPending ? (
            <Loading message="A processar o seu voto..." />
          ) : (
            <>
              {/* Voting Button */}
              <div className="text-center">
                <button
                  onClick={handleVote}
                  disabled={isPending || selectedParticipant === null}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-3 rounded-lg shadow-md transition-all duration-300 ease-in-out disabled:opacity-50"
                >
                  Votar via Conta Inteligente
                </button>
              </div>
  
              {/* Participants List */}
              {Array.isArray(participants) && (
                <div className="mt-8">
                  <h2 className="text-2xl font-semibold mb-6 text-center">Selecione um Candidato</h2>
                  <ul className="space-y-4">
                    {participants.map((p: any, idx: number) => (
                      <li
                        key={idx}
                        onClick={() => setSelectedParticipant(idx)}
                        className={`flex items-center gap-4 p-6 rounded-xl shadow-lg border cursor-pointer transition-all duration-300 ease-in-out hover:shadow-xl ${
                          selectedParticipant === idx ? 'bg-blue-100 border-blue-600' : 'bg-white hover:bg-gray-100 border-gray-300'
                        }`}
                      >
                        <input
                          type="radio"
                          checked={selectedParticipant === idx}
                          onChange={() => setSelectedParticipant(idx)}
                          className="form-radio h-5 w-5 text-blue-600"
                        />
                        <div className="flex-1">
                          <span className="text-lg font-medium text-gray-900">{p.name}</span>
                          <div className="text-sm text-gray-500 mt-1">{p.voteCount.toString()} votos</div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </main>
  
        {/* Error Message */}
        {error && <p className="text-red-500 text-center text-lg">{error}</p>}
      </div>
    </div>
  );
}
