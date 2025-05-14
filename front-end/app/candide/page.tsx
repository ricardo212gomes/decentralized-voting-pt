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

const electionAddress = '0x04fd71B51648d9Bbce9d40fc179E76621f45Cb4C';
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
      throw new Error('Backend signature failed');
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
      if (!receipt.success) throw new Error("Whitelist transaction failed");

      await refetchIsWhitelisted();
      console.log("Whitelisted successfully:", receipt.receipt.transactionHash);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Something went wrong during whitelisting');
    } finally {
      setIsPending(false);
    }
  };

  const handleVote = async () => {
    if (!email || !emailHash || selectedParticipant === null) {
      setError("Please select a candidate and ensure you're signed in.");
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
        console.log('Vote cast successfully:', receipt.receipt.transactionHash);
      } else {
        setError('Voting operation failed');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Something went wrong during voting');
    } finally {
      setIsPending(false);
    }
  };

  if (isWhitelisted === undefined || hasVoted === undefined || isPending === undefined) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loading message="Checking eligibility..." />
      </div>
    );
  }
  
  return (
    <div className="grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8 pb-20 gap-16 sm:p-20">
      <main className="flex flex-col gap-[32px] row-start-2 items-center sm:items-start">
        {isWhitelisted === false ? (
          isPending ? (
            <Loading message="Whitelisting in progress..." />
          ) : (
            <p className="text-lg text-red-500">
              You are not whitelisted. Something went wrong. Please refresh or try again.
            </p>
          )
        ) : hasJustVoted ? (
          <div className="text-center">
            <h2 className="text-xl font-bold text-green-600">✅ Vote Submitted!</h2>
            <p className="text-gray-700 mt-2">Thank you for participating in the election.</p>
          </div>
        ) : hasVoted ? (
          <p className="text-lg text-green-600 font-semibold">You have already voted. Thank you!</p>
        ) : isPending ? (
          <Loading message="Processing your vote..." />
        ) : (
          <>
            <button
              onClick={handleVote}
              disabled={isPending || selectedParticipant === null}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-2 rounded disabled:opacity-50"
            >
              Vote via Smart Account
            </button>
  
            {Array.isArray(participants) && (
              <div className="mt-8">
                <h2 className="text-xl font-bold mb-4">Participants</h2>
                <ul className="space-y-2">
                  {participants.map((p: any, idx: number) => (
                    <li
                      key={idx}
                      onClick={() => setSelectedParticipant(idx)}
                      className={`flex items-center gap-4 p-4 rounded-xl shadow-sm border transition-all cursor-pointer ${
                        selectedParticipant === idx ? 'bg-blue-100 border-blue-600' : 'bg-white hover:shadow-md'
                      }`}
                    >
                      <input
                        type="radio"
                        checked={selectedParticipant === idx}
                        onChange={() => setSelectedParticipant(idx)}
                        className="form-radio h-5 w-5 text-blue-600"
                      />
                      <span className="text-gray-900 font-medium">{p.name}</span>
                      <span className="ml-auto text-sm text-gray-500">{p.voteCount.toString()} votes</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
  
        {error && <p className="text-red-500">{error}</p>}
      </main>
    </div>
  );
}
