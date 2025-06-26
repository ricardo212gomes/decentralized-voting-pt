'use client';
import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useReadContract } from 'wagmi';
import { electionAbi } from '../abi/electionAbi';
import dynamic from 'next/dynamic';
import Loading from '@/components/Loading';
import { redirect } from 'next/navigation';
import ProposalModal from '@/components/ProposalModal';

const electionAddress = process.env.NEXT_PUBLIC_ELECTION_CONTRACT_ADDRESS as `0x${string}`;
const VotePieChart = dynamic(() => import('@/components/VotePieChart'), { ssr: false });

interface Candidate {
  name: string;
  proposal: string;
  imageURL: string;
  voteCount: bigint;
}

function formatDeadline(timestamp?: bigint): string {
  if (!timestamp) return 'Desconhecido';
  const date = new Date(Number(timestamp) * 1000);
  return date.toLocaleString('pt-PT', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// New helper to get HH:MM:SS remaining
function getRemainingTime(deadline?: bigint): string {
  if (!deadline) return '';
  const ms = Number(deadline) * 1000 - Date.now();
  if (ms <= 0) return '00:00:00';

  const hours = Math.floor(ms / (1000 * 60 * 60));
  const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((ms % (1000 * 60)) / 1000);
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export default function Dashboard() {
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [hasDeadlinePassed, setHasDeadlinePassed] = useState(false);
  const [remainingTime, setRemainingTime] = useState('');
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status === 'unauthenticated') {
      redirect('/');
    }
  }, [status]);

  const { data: candidates, isLoading } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'getCandidates',
  });

  const { data: deadline } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'votingDeadline',
  }) as { data: bigint | undefined };
  
  useEffect(() => {
    if (deadline) {
      const now = Date.now();
      const deadlineMs = Number(deadline) * 1000;
      setHasDeadlinePassed(now > deadlineMs);
    }
  }, [deadline]);

  // Live countdown effect
  useEffect(() => {
    if (!deadline || hasDeadlinePassed) return;

    const interval = setInterval(() => {
      setRemainingTime(getRemainingTime(deadline));
    }, 1000);

    return () => clearInterval(interval);
  }, [deadline, hasDeadlinePassed]);

  const { data: blankVotesData } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'getBlankVotes',
  }) as { data: bigint | undefined };

  const blankVotes = blankVotesData ?? 0n;

  const totalVotes = (candidates as Candidate[])?.reduce(
    (sum, c) => sum + BigInt(c.voteCount),
    0n
  ) ?? 0n;

  if (isLoading) {
    return <Loading message="A carregar estatísticas de votação..." />;
  }

  if (!Array.isArray(candidates)) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-[#F2F0EC] animate-fade-in">
        <p className="text-lg text-red-600 font-semibold">Erro: Formato de dados inesperado do contrato.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F2F0EC] px-4 py-10 sm:px-10">
      <div className="max-w-6xl mx-auto space-y-10">
        <h1 className="text-4xl font-bold text-center text-green-800 tracking-tight">
          🇵🇹 Painel da Eleição
        </h1>

        {deadline && (
          <p className="text-center text-sm text-gray-700 mt-2">
            🗓️ {hasDeadlinePassed ? (
              <span className="font-medium text-red-600">
                Votação encerrada em {formatDeadline(deadline)}
              </span>
            ) : (
              <>Termina em {formatDeadline(deadline)} {remainingTime && <>— {remainingTime}</>}</>
            )}
          </p>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Candidate List */}
          <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
            <h2 className="text-2xl font-semibold mb-6 text-red-700">Candidatos</h2>
            <ul className="divide-y divide-gray-300">
              {candidates.map((c: Candidate, idx: number) => {
                const percent = totalVotes > 0n
                  ? Number((BigInt(c.voteCount) * 100n) / totalVotes)
                  : 0;

                return (
                  <li key={idx} className="py-3 flex items-center space-x-3">
                    <img
                      src={c.imageURL}
                      alt={`${c.name} logo`}
                      className="w-10 h-10 object-contain rounded"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-gray-900 truncate">
                          {c.name}
                        </h3>
                        <button
                          onClick={() => setSelectedCandidate(c)}
                          className="text-xs text-white bg-green-600 hover:bg-green-700 rounded cursor-pointer px-2 py-0.5"
                        >
                          Ver proposta
                        </button>
                      </div>

                      <div className="flex items-center justify-between mt-1">
                        <span className="text-sm font-medium text-gray-900">
                          {c.voteCount.toString()} {c.voteCount === 1n ? 'voto' : 'votos'} ({percent}%)
                        </span>
                        <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden ml-4 flex-shrink-0">
                          <div
                            className="h-full bg-red-500 transition-all duration-500"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Pie Chart */}
          <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
            <h2 className="text-2xl font-semibold mb-6 text-red-700">Distribuição de Votos</h2>
            <VotePieChart
              data={[
                ...candidates.map((c: Candidate) => ({
                  name: c.name,
                  value: Number(c.voteCount),
                })),
                { name: 'Voto em Branco', value: Number(blankVotes) },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Modal */}
      {selectedCandidate && (
        <ProposalModal
          candidate={selectedCandidate}
          onClose={() => setSelectedCandidate(null)}
        />
      )}
    </div>
  );
}
