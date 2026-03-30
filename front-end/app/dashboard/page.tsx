'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useReadContract } from 'wagmi';
import dynamic from 'next/dynamic';
import Loading from '@/components/Loading';
import ProposalModal from '@/components/ProposalModal';
import { Candidate, enrichCandidates, OnchainCandidate } from '@/lib/candidateMeta';
import { electionAbi } from '../abi/electionAbi';

const electionAddress =
  process.env.NEXT_PUBLIC_ELECTION_CONTRACT_ADDRESS as `0x${string}`;

const VotePieChart = dynamic(() => import('@/components/VotePieChart'), {
  ssr: false,
});

/* ---------------- helpers ---------------- */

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

function getRemainingTime(deadline?: bigint): string {
  if (!deadline) return '';

  const ms = Number(deadline) * 1000 - Date.now();
  if (ms <= 0) return '00:00:00';

  const hours = Math.floor(ms / 3_600_000);
  const minutes = Math.floor((ms % 3_600_000) / 60_000);
  const seconds = Math.floor((ms % 60_000) / 1_000);

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(
    2,
    '0'
  )}:${String(seconds).padStart(2, '0')}`;
}

/* ---------------- component ---------------- */

export default function Dashboard() {
  const [selectedCandidate, setSelectedCandidate] =
    useState<Candidate | null>(null);

  const [remainingTime, setRemainingTime] = useState('');
  const [hasDeadlinePassed, setHasDeadlinePassed] = useState(false);

  /* -------- contract reads -------- */

  const { data: candidatesRaw, isLoading } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'getCandidates',
  });

  const { data: deadline } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'deadline',
  }) as { data?: bigint };

  const { data: blankVotesRaw } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'getBlankVotes',
  }) as { data?: bigint };

  const candidates = useMemo(
    () =>
      Array.isArray(candidatesRaw)
        ? enrichCandidates(candidatesRaw as OnchainCandidate[])
        : undefined,
    [candidatesRaw]
  );
  const blankVotes = blankVotesRaw ?? 0n;

  /* -------- derived state -------- */

  const totalCandidateVotes = useMemo(() => {
    if (!candidates) return 0n;
    return candidates.reduce((sum, c) => sum + c.voteCount, 0n);
  }, [candidates]);
  const totalCountedVotes = totalCandidateVotes + blankVotes;

  const chartData = useMemo(() => {
    if (!candidates) return [];

    return [
      ...candidates.map((c) => ({
        name: c.name,
        value: Number(c.voteCount),
      })),
      { name: 'Voto em Branco', value: Number(blankVotes) },
    ];
  }, [candidates, blankVotes]);

  /* -------- effects -------- */

  // Deadline + countdown (live)
  useEffect(() => {
    if (!deadline) return;

    const update = () => {
      const msLeft = Number(deadline) * 1000 - Date.now();
      setHasDeadlinePassed(msLeft <= 0);
      setRemainingTime(getRemainingTime(deadline));
    };

    update(); // immediate render
    const interval = setInterval(update, 1000);

    return () => clearInterval(interval);
  }, [deadline]);

  /* -------- guards -------- */

  if (isLoading) {
    return <Loading message="A carregar estatísticas de votação..." />;
  }

  if (!Array.isArray(candidates)) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-[#F2F0EC]">
        <p className="text-lg text-red-600 font-semibold">
          Erro ao carregar dados do contrato.
        </p>
      </div>
    );
  }

  /* -------- render -------- */

  return (
    <div className="min-h-screen bg-[#F2F0EC] px-4 py-10 sm:px-10">
      <div className="max-w-6xl mx-auto space-y-10">
        <h1 className="text-4xl font-bold text-center text-green-800">
          🇵🇹 Painel da Eleição
        </h1>

        {deadline && (
          <p className="text-center text-sm text-gray-700">
            🗓️{' '}
            {hasDeadlinePassed ? (
              <span className="font-medium text-red-600">
                Votação encerrada em {formatDeadline(deadline)}
              </span>
            ) : (
              <>
                Termina em {formatDeadline(deadline)}
                {remainingTime && <> — {remainingTime}</>}
              </>
            )}
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <MetricCard
            label="Votos válidos"
            value={totalCandidateVotes.toString()}
          />
          <MetricCard
            label="Votos em branco"
            value={blankVotes.toString()}
          />
          <MetricCard
            label="Total contabilizado"
            value={totalCountedVotes.toString()}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Candidates */}
          <div className="bg-white p-6 rounded-2xl shadow border">
            <h2 className="text-2xl font-semibold mb-6 text-red-700">
              Candidatos
            </h2>

            <ul className="divide-y divide-gray-300">
              {candidates.map((c, idx) => {
                const percent =
                  totalCountedVotes > 0n
                    ? Number((c.voteCount * 100n) / totalCountedVotes)
                    : 0;

                return (
                  <li key={idx} className="py-3 flex gap-3 items-center">
                    <Image
                      src={c.imageSrc}
                      alt={c.name}
                      width={40}
                      height={40}
                      className="w-10 h-10 object-contain rounded"
                    />

                    <div className="flex-1">
                      <div className="flex justify-between items-center">
                        <h3 className="font-semibold truncate text-gray-900">{c.name}</h3>
                        <button
                          type="button"
                          onClick={() => setSelectedCandidate(c)}
                          className="text-xs bg-green-600 hover:bg-green-700 text-white rounded px-2 py-0.5 cursor-pointer"
                        >
                          Ver proposta
                        </button>
                      </div>

                      <div className="flex justify-between items-center mt-1">
                        <span className="text-sm text-gray-900">
                          {c.voteCount.toString()} votos ({percent}%)
                        </span>

                        <div className="w-24 h-2 bg-gray-200 rounded overflow-hidden">
                          <div
                            className="h-full bg-red-500 transition-all"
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

          {/* Pie chart */}
          <div className="bg-white p-6 rounded-2xl shadow border">
            <h2 className="text-2xl font-semibold mb-6 text-red-700">
              Distribuição de Votos
            </h2>

            <VotePieChart
              data={chartData}
            />
          </div>
        </div>
      </div>

      {selectedCandidate && (
        <ProposalModal
          candidate={selectedCandidate}
          onClose={() => setSelectedCandidate(null)}
        />
      )}
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <p className="text-sm font-medium text-gray-600">{label}</p>
      <p className="mt-1 text-3xl font-bold text-green-800">{value}</p>
    </div>
  );
}
