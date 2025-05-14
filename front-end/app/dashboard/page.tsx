'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useReadContract } from 'wagmi';
import { electionAbi } from '../abi/electionAbi';
import Loading from '@/components/Loading';

const electionAddress = '0x04fd71B51648d9Bbce9d40fc179E76621f45Cb4C';

// Optional: define a Participant interface for better clarity
interface Participant {
  name: string;
  voteCount: bigint;
  description?: string;
}

export default function Dashboard() {
  const [error, setError] = useState<string | null>(null);
  const { data: session } = useSession();

  const { data: participants, isLoading } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'getParticipants',
  });

  if (!participants) {
    return <Loading message="Loading voting stats..." />;
  }

  if (error) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <p className="text-lg text-red-500">{error}</p>
      </div>
    );
  }

  if (!Array.isArray(participants)) {
  return (
    <div className="flex justify-center items-center min-h-screen">
      <p className="text-lg text-red-500">Error: Unexpected data format from contract.</p>
    </div>
  );
}

  const totalVotes = participants.reduce((sum, p) => sum + BigInt(p.voteCount), 0n);

  return (
    <div className="grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8 pb-20 gap-16 sm:p-20">
      <main className="flex flex-col gap-[32px] row-start-2 items-center sm:items-start">
        <h1 className="text-2xl font-bold mb-4">Voting Stats</h1>
        <div className="mt-8 w-full max-w-2xl">
          <h2 className="text-xl font-semibold mb-4">Candidates</h2>
          <ul className="space-y-4">
            {participants.map((p: Participant, idx: number) => {
              const percent = totalVotes > 0n
                ? Number((BigInt(p.voteCount) * 100n) / totalVotes)
                : 0;

              return (
                <li
                  key={idx}
                  className="p-4 border rounded-xl shadow-sm bg-white hover:shadow-md transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-gray-900">{p.name}</span>
                    <span className="text-sm text-gray-500">
                      {p.voteCount.toString()} votes ({percent}%)
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-500"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </main>
    </div>
  );
}
