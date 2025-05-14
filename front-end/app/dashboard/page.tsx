'use client';
import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useReadContract } from 'wagmi';
import { electionAbi } from '../abi/electionAbi';
import Loading from '@/components/Loading';
import dynamic from 'next/dynamic';

const electionAddress = '0x04fd71B51648d9Bbce9d40fc179E76621f45Cb4C';
const VotePieChart = dynamic(() => import('@/components/VotePieChart'), { ssr: false });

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
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-200 animate-fade-in">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-400 border-t-transparent mx-auto" />
          <p className="text-gray-700 text-lg font-medium">Loading voting stats...</p>
        </div>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-200 animate-fade-in">
        <p className="text-lg text-red-500 font-semibold">{error}</p>
      </div>
    );
  }
  
  if (!Array.isArray(participants)) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-200 animate-fade-in">
        <p className="text-lg text-red-500 font-semibold">Error: Unexpected data format from contract.</p>
      </div>
    );
  }

  const totalVotes = participants.reduce((sum, p) => sum + BigInt(p.voteCount), 0n);

  return (
    <div className="min-h-screen bg-gray-200 px-4 py-10 sm:px-10">
      <div className="max-w-6xl mx-auto space-y-10">
        <h1 className="text-3xl font-bold text-center text-gray-800">Election Dashboard</h1>
  
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Candidate List */}
          <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
            <h2 className="text-2xl font-semibold mb-6 text-gray-700">Candidates</h2>
            <ul className="space-y-5">
              {participants.map((p: Participant, idx: number) => {
                const percent = totalVotes > 0n
                  ? Number((BigInt(p.voteCount) * 100n) / totalVotes)
                  : 0;
  
                return (
                  <li key={idx} className="space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-medium text-gray-900">{p.name}</span>
                      <span className="text-sm text-gray-500">
                        {p.voteCount.toString()} votes ({percent}%)
                      </span>
                    </div>
                    <div className="h-3 w-full bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 transition-all duration-500"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
  
          {/* Pie Chart */}
          <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
            <h2 className="text-2xl font-semibold mb-6 text-gray-700">Vote Distribution</h2>
            <VotePieChart
              data={participants.map((p: Participant) => ({
                name: p.name,
                value: Number(p.voteCount),
              }))}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
