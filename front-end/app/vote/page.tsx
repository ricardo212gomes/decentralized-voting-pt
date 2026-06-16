'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { Dialog, DialogPanel, DialogTitle, Transition } from '@headlessui/react';
import { MaxUint256 } from 'ethers';
import { useReadContract } from 'wagmi';
import { electionAbi } from '../abi/electionAbi';
import Loading from '@/components/Loading';
import { isAdult } from '@/lib/age';
import { Candidate, enrichCandidates, OnchainCandidate } from '@/lib/candidateMeta';
import { useSession } from '@/components/SessionProvider';

const electionAddress =
  process.env.NEXT_PUBLIC_ELECTION_CONTRACT_ADDRESS as `0x${string}`;
const BLANK_VOTE_ID = MaxUint256;
const VOTE_ERROR_MESSAGES: Record<string, string> = {
  UNDERAGE: 'Tem de ter pelo menos 18 anos para votar.',
  ALREADY_VOTED: 'Este eleitor já registou um voto.',
  VOTING_ENDED: 'A votação já terminou.',
  INVALID_CANDIDATE: 'A seleção enviada é inválida.',
  missing_config: 'A aplicação não está configurada corretamente para votar.',
  missing_aa_config:
    'Faltam as configurações do bundler/paymaster para esta rede.',
};

export default function Vote() {
  const session = useSession();
  const nif = session.user.nif;
  const nifHash = session.user.nifHash;

  const [error, setError] = useState<string | null>(null);
  const [isVoting, setIsVoting] = useState(false);
  const [hasJustVoted, setHasJustVoted] = useState(false);
  const [selectedCandidate, setSelectedCandidate] =
    useState<bigint | null>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const isBlankVoteSelected = selectedCandidate === BLANK_VOTE_ID;

  const [hasDeadlinePassed, setHasDeadlinePassed] = useState(false);
  const [isDeadlineLoaded, setIsDeadlineLoaded] = useState(false);
  const birthDate = session.user.dataNascimento;

  const isUnderage = useMemo(() => {
    if (!birthDate) return true;

    return !isAdult(birthDate);
  }, [birthDate]);

  /* ---------------- Reads ---------------- */

  const { data: deadline } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'deadline',
  });

  const { data: canVote, refetch: refetchCanVote } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'canVote',
    args: nifHash ? [nifHash] : undefined,
    query: { enabled: !!nifHash && isDeadlineLoaded },
  });

  const { data: candidatesData } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'getCandidates',
  });

  const candidates = useMemo(
    () =>
      Array.isArray(candidatesData)
        ? enrichCandidates(candidatesData as OnchainCandidate[])
        : [],
    [candidatesData]
  );

  const selectedVoteLabel = useMemo(() => {
    if (selectedCandidate === null) return null;
    if (selectedCandidate === BLANK_VOTE_ID) return 'Voto em Branco';

    return candidates[Number(selectedCandidate)]?.name ?? null;
  }, [candidates, selectedCandidate]);

  /* ---------------- Deadline ---------------- */

  useEffect(() => {
    if (!deadline) return;

    const now = Date.now();
    const deadlineMs = Number(deadline) * 1000;

    setHasDeadlinePassed(now > deadlineMs);
    setIsDeadlineLoaded(true);
  }, [deadline]);

  /* ---------------- Vote ---------------- */

  const requestVoteConfirmation = () => {
    if (selectedCandidate === null) {
      setError('Selecione um candidato.');
      return;
    }

    setError(null);
    setIsConfirmModalOpen(true);
  };

  const handleVote = async () => {
    if (selectedCandidate === null) {
      setError('Selecione um candidato.');
      return;
    }

    setIsConfirmModalOpen(false);
    setError(null);
    setIsVoting(true);

    try {
      const res = await fetch('/api/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidate: selectedCandidate.toString(),
        }),
      });

      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(
          data.error
            ? VOTE_ERROR_MESSAGES[data.error] ?? 'Erro ao submeter o voto.'
            : 'Erro ao submeter o voto.'
        );
        return;
      }

      await refetchCanVote();
      setHasJustVoted(true);
    } catch {
      setError('Erro ao submeter o voto.');
    } finally {
      setIsVoting(false);
    }
  };

  /* ---------------- Gates ---------------- */

  if (!isDeadlineLoaded) return <Loading message="A carregar eleição..." />;
  
  if (hasDeadlinePassed) {
    return (
      <CenteredMessage
        title="⏰ As votações estão encerradas."
        subtitle="Obrigado pela participação."
      />
    );
  }

  if (isUnderage) {
    return (
      <CenteredMessage
        title="🚫 Não elegível para votar"
        subtitle="É necessário ter pelo menos 18 anos para participar."
      />
    );
  }

  if (canVote === undefined) {
    return <Loading message="A verificar estado..." />;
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
            <div className="text-center space-y-2">
              <p className="text-lg text-green-700 font-semibold">
                ✅ Voto Submetido!
              </p>
              <p className="text-gray-600">Obrigado por participar.</p>
            </div>
          ) : !canVote ? (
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
                type="button"
                aria-pressed={isBlankVoteSelected}
                onClick={() => setSelectedCandidate(BLANK_VOTE_ID)}
                className={`w-full py-2 rounded-md font-medium border transition-all cursor-pointer ${
                  isBlankVoteSelected
                    ? 'border-green-700 bg-green-100 text-green-900'
                    : 'border-gray-300 bg-white text-gray-600 hover:bg-gray-100'
                }`}
              >
                Votar em Branco
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={requestVoteConfirmation}
                  disabled={selectedCandidate === null}
                  className="bg-green-700 hover:bg-green-800 text-white font-semibold px-8 py-3 rounded-lg shadow-md disabled:opacity-50 cursor-pointer"
                >
                  Submeter Voto
                </button>
              </div>
            </>
          )}
        </main>
      </div>

      <ConfirmVoteModal
        isOpen={isConfirmModalOpen}
        voteLabel={selectedVoteLabel}
        onClose={() => setIsConfirmModalOpen(false)}
        onConfirm={handleVote}
      />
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
    <div className="min-h-screen bg-[#F2F0EC] pt-16 px-4">
      <div className="max-w-2xl mx-auto text-center bg-white p-8 rounded-2xl shadow-lg border border-gray-200">
        <h2 className="text-2xl font-bold text-gray-700">{title}</h2>
        <p className="text-gray-600 mt-2">{subtitle}</p>
      </div>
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
      {candidates.map((c, idx) => {
        const candidateIndex = BigInt(idx);
        const isSelected = selected === candidateIndex;

        return (
          <li
            key={idx}
            role="button"
            tabIndex={0}
            aria-pressed={isSelected}
            onClick={() => onSelect(candidateIndex)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onSelect(candidateIndex);
              }
            }}
            className={`cursor-pointer p-4 rounded-xl shadow-md border transition-all ${
              isSelected
                ? 'border-green-700 bg-green-100'
                : 'bg-white border-gray-300'
            }`}
          >
            <div className="flex items-center gap-4">
              <Image
                src={c.imageSrc}
                alt={c.name}
                width={64}
                height={64}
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
        );
      })}
    </ul>
  );
}

function ConfirmVoteModal({
  isOpen,
  voteLabel,
  onClose,
  onConfirm,
}: {
  isOpen: boolean;
  voteLabel: string | null;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog
        as="div"
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        onClose={onClose}
      >
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-sm"
          aria-hidden="true"
        />

        <DialogPanel className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 text-left shadow-xl">
          <DialogTitle className="text-xl font-semibold text-gray-900">
            Confirmar voto
          </DialogTitle>

          <div className="mt-4 space-y-4">
            <div className="rounded-lg border border-green-200 bg-green-50 p-4">
              <p className="text-sm font-medium text-green-900">
                Opção selecionada
              </p>
              <p className="mt-1 text-lg font-semibold text-green-800">
                {voteLabel ?? 'Voto selecionado'}
              </p>
            </div>

            <p className="text-sm leading-6 text-gray-700">
              Este processo é irreversível. Depois de confirmar, o voto será
              registado e não poderá ser alterado.
            </p>
          </div>

          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 cursor-pointer"
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={onConfirm}
              className="rounded-md bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800 cursor-pointer"
            >
              Confirmar e submeter
            </button>
          </div>
        </DialogPanel>
      </Dialog>
    </Transition>
  );
}
