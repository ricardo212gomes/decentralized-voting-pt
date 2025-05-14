'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useReadContract } from 'wagmi';
import { electionAbi } from '../abi/electionAbi';
import Loading from '@/components/Loading';

const electionAddress = '0x04fd71B51648d9Bbce9d40fc179E76621f45Cb4C';

export default function Dashboard() {
  const [error, setError] = useState<string | null>(null);
  const { data: session } = useSession();

  const { data: participants, isLoading } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'getParticipants',
  });

  useEffect(() => {
    if (!session) {
      setError('Please log in to view the election stats');
    }
  }, [session]);

  if (isLoading) {
    return <Loading message="Loading voting stats..." />;
  }

  if (error) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <p className="text-lg text-red-500">{error}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8 pb-20 gap-16 sm:p-20">
      <main className="flex flex-col gap-[32px] row-start-2 items-center sm:items-start">
        <h1 className="text-2xl font-bold mb-4">Voting Stats</h1>
        {Array.isArray(participants) && participants.length > 0 ? (
          <div className="mt-8">
            <h2 className="text-xl font-bold mb-4">Candidates</h2>
            <ul className="space-y-2">
              {participants.map((p: any, idx: number) => (
                <li
                  key={idx}
                  className="flex items-center gap-4 p-4 rounded-xl shadow-sm border transition-all"
                >
                  <span className="text-gray-900 font-medium">{p.name}</span>
                  <span className="ml-auto text-sm text-gray-500">{p.voteCount.toString()} votes</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p>No candidates available or voting stats are not yet available.</p>
        )}
      </main>
    </div>
  );
}
