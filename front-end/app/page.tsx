'use client';

import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useWriteContract, useReadContract } from 'wagmi';
import { useState } from 'react';
import { electionAbi } from "./abi/electionAbi";

const electionAddress = '0x5FbDB2315678afecb367f032d93F642f64180aa3';

export default function Home() {
  const { writeContractAsync, isPending } = useWriteContract();
  const [error, setError] = useState<string | null>(null);

  // Optional: Read the current number
  const { data: number, refetch } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'number',
  });

  const handleIncrement = async () => {
    try {
      await writeContractAsync({
        address: electionAddress,
        abi: electionAbi,
        functionName: 'increment',
        args: [],
      });
      setError(null);
      refetch(); // Refresh number after increment
    } catch (err: any) {
      setError(err.message || 'Transaction failed');
    }
  };

  return (
    <div className="grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8 pb-20 gap-16 sm:p-20 font-[family-name:var(--font-geist-sans)]">
      <main className="flex flex-col gap-[32px] row-start-2 items-center sm:items-start">
        <ConnectButton />

        <button
          onClick={handleIncrement}
          disabled={isPending}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-2 rounded"
        >
          {isPending ? 'Incrementing...' : 'Increment'}
        </button>

        {typeof number === 'bigint' && (
          <p className="text-lg">Current number: {number.toString()}</p>
        )}

        {error && <p className="text-red-500">{error}</p>}
      </main>
    </div>
  );
}
