'use client';

import { useEffect, useMemo, useState } from 'react';
import { MaxUint256 } from 'ethers';
import { hashEmail } from '@/lib/hash';
import { useReadContract } from 'wagmi';
import { electionAbi } from '../abi/electionAbi';
import Loading from '@/components/Loading';
import { AppSession } from '@/lib/auth';

const electionAddress =
  process.env.NEXT_PUBLIC_ELECTION_CONTRACT_ADDRESS as `0x${string}`;

interface Candidate {
  name: string;
  voteCount: bigint;
  proposal: string;
  imageURL: string;
}

export default function Vote({ session }: { session: AppSession }) {
  /* ---------------- Derived session data ---------------- */

  const email = 'ricardo212dev54@gmail.com'
  const nif = session?.user?.nif ?? null;

  const emailHash = useMemo(() => {
    if (!email) return null;
    return hashEmail(email);
  }, [email]);

  /* ---------------- Local state ---------------- */

  const [error, setError] = useState<string | null>(null);
  const [isWhitelisting, setIsWhitelisting] = useState(false);
  const [isVoting, setIsVoting] = useState(false);
  const [hasJustVoted, setHasJustVoted] = useState(false);
  const [selectedCandidate, setSelectedCandidate] =
    useState<bigint | null>(null);

  const [hasDeadlinePassed, setHasDeadlinePassed] = useState(false);
  const [isDeadlineLoaded, setIsDeadlineLoaded] = useState(false);

  /* ---------------- Contract Reads ---------------- */

  const { data: deadline } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'votingDeadline',
  });

  const { data: isWhitelisted, refetch: refetchIsWhitelisted } =
    useReadContract({
      address: electionAddress,
      abi: electionAbi,
      functionName: 'isEmailWhitelisted',
      args: emailHash ? [emailHash] : undefined,
      query: {
        enabled: !!emailHash && isDeadlineLoaded && !hasDeadlinePassed,
      },
    });

  const { data: hasVoted, refetch: refetchHasVoted } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'hasVoted',
    args: emailHash ? [emailHash] : undefined,
    query: {
      enabled: !!emailHash && isDeadlineLoaded && !hasDeadlinePassed,
    },
  });

  const { data: candidatesData } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'getCandidates',
  });

  const candidates: Candidate[] = Array.isArray(candidatesData)
    ? (candidatesData as Candidate[])
    : [];

  /* ---------------- Deadline Logic ---------------- */

  useEffect(() => {
    if (!deadline) return;

    const now = Date.now();
    const deadlineMs = Number(deadline) * 1000;

    setHasDeadlinePassed(now > deadlineMs);
    setIsDeadlineLoaded(true);
  }, [deadline]);

  /* ---------------- Auto-whitelist ---------------- */

  useEffect(() => {
    if (
      isDeadlineLoaded &&
      !hasDeadlinePassed &&
      email &&
      emailHash &&
      isWhitelisted === false
    ) {
      handleWhitelist();
    }
  }, [email, emailHash, isWhitelisted, hasDeadlinePassed, isDeadlineLoaded]);

  /* ---------------- Whitelist ---------------- */

  const handleWhitelist = async () => {
    if (!email || !nif) {
      setError('Sessão inválida.');
      return;
    }

    setError(null);
    setIsWhitelisting(true);

    try {
      const res = await fetch('/api/voting/whitelist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, nif }),
      });

      if (!res.ok) {
        throw new Error('Whitelist request failed');
      }

      await refetchIsWhitelisted();
    } catch (err) {
      setError('Erro ao tentar entrar na whitelist.');
    } finally {
      setIsWhitelisting(false);
    }
  };

  /* ---------------- Vote ---------------- */

  const handleVote = async () => {
    if (!email || !nif) {
      setError('Sessão inválida.');
      return;
    }

    if (selectedCandidate === null) {
      setError('Selecione um candidato.');
      return;
    }

    setError(null);
    setIsVoting(true);

    try {
      const res = await fetch('/api/voting/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          nif,
          candidate: selectedCandidate.toString(),
        }),
      });

      if (!res.ok) {
        throw new Error('Vote failed');
      }

      await refetchHasVoted();
      setHasJustVoted(true);
    } catch {
      setError('Erro ao submeter o voto.');
    } finally {
      setIsVoting(false);
    }
  };

  /* ---------------- Render Gates ---------------- */

  if (!email || !nif) {
    return <Loading message="Sessão inválida..." />;
  }

  if (!isDeadlineLoaded) {
    return <Loading message="A carregar dados da eleição..." />;
  }

  if (hasDeadlinePassed) {
    return (
      <CenteredMessage
        title="⏰ As votações estão encerradas."
        subtitle="Obrigado pela sua participação."
      />
    );
  }

  if (
    !emailHash ||
    isWhitelisted === undefined ||
    (isWhitelisted === false && !isWhitelisting)
  ) {
    return <Loading message="A verificar elegibilidade..." />;
  }

  if (isWhitelisting) {
    return <Loading message="A registar na whitelist..." />;
  }

  if (isVoting) {
    return <Loading message="A submeter o seu voto..." />;
  }

  /* ---------------- UI ---------------- */

  return (
    <div className="min-h-screen bg-[#F2F0EC] py-10 px-4 sm:px-10">
      <div className="max-w-4xl mx-auto space-y-10">
        <h1 className="text-4xl font-bold text-center text-green-800">
          🇵🇹 Votação Nacional
        </h1>

        {error && (
          <div className="bg-red-100 text-red-700 p-4 rounded-md text-center">
            {error}
          </div>
        )}

        <main className="bg-white p-8 rounded-2xl shadow-lg border border-gray-200 space-y-8">
          {hasJustVoted ? (
            <CenteredMessage
              title="✅ Voto Submetido!"
              subtitle="Obrigado por participar nas eleições."
            />
          ) : hasVoted ? (
            <p className="text-lg text-green-700 font-semibold text-center">
              Já votou. Obrigado!
            </p>
          ) : (
            <>
              <CandidateList
                candidates={candidates}
                selected={selectedCandidate}
                onSelect={setSelectedCandidate}
              />

              <button
                onClick={() => setSelectedCandidate(MaxUint256)}
                disabled={isVoting}
                className="w-full py-2 rounded-md font-medium text-gray-600 border border-gray-300 hover:bg-gray-100"
              >
                Votar em Branco
              </button>

              <div className="text-center">
                <button
                  onClick={handleVote}
                  disabled={selectedCandidate === null || isVoting}
                  className="bg-green-700 hover:bg-green-800 text-white font-semibold px-8 py-3 rounded-lg shadow-md disabled:opacity-50"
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

/* ---------------- Small UI Components ---------------- */

function CenteredMessage({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="text-center">
      <h2 className="text-2xl font-bold text-gray-700">{title}</h2>
      <p className="text-gray-600 mt-2">{subtitle}</p>
    </div>
  );
}

function CandidateList({
  candidates,
  selected,
  onSelect,
}: {
  candidates: Candidate[];
  selected: bigint | null;
  onSelect: (value: bigint) => void;
}) {
  return (
    <ul className="grid sm:grid-cols-2 gap-6 mb-8">
      {candidates.map((c, idx) => (
        <li
          key={idx}
          onClick={() => onSelect(BigInt(idx))}
          className={`cursor-pointer p-4 rounded-xl shadow-md border transition-all ${
            selected === BigInt(idx)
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
              <h3 className="text-lg font-bold text-gray-800">
                {c.name}
              </h3>
              <p className="text-sm text-gray-600">
                {c.voteCount.toString()}{' '}
                {c.voteCount === 1n ? 'voto' : 'votos'}
              </p>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}