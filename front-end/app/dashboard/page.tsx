'use client';
import { useState, Fragment } from 'react';
import { useSession } from 'next-auth/react';
import { useReadContract } from 'wagmi';
import { electionAbi } from '../abi/electionAbi';
import dynamic from 'next/dynamic';
import { Dialog, Transition } from '@headlessui/react';

const electionAddress = '0x6C0076FcA5E6802206606662Bc3C6810CF419A64';
const VotePieChart = dynamic(() => import('@/components/VotePieChart'), { ssr: false });

interface Participant {
  name: string;
  proposal: string;
  imageURL: string;
  voteCount: bigint;
}

export default function Dashboard() {
  const [error, setError] = useState<string | null>(null);
  const [selectedParticipant, setSelectedParticipant] = useState<Participant | null>(null);
  const { data: session } = useSession();

  const { data: participants, isLoading } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'getParticipants',
  });

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-200 animate-fade-in">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-400 border-t-transparent mx-auto" />
          <p className="text-gray-700 text-lg font-medium">A carregar estatísticas de votação...</p>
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
        <p className="text-lg text-red-500 font-semibold">Erro: Formato de dados inesperado do contrato.</p>
      </div>
    );
  }

  const totalVotes = participants.reduce((sum, p) => sum + BigInt(p.voteCount), 0n);

  return (
    <div className="min-h-screen bg-gray-200 px-4 py-10 sm:px-10">
      <div className="max-w-6xl mx-auto space-y-10">
        <h1 className="text-3xl font-bold text-center text-gray-800">Painel da Eleição</h1>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Participant List */}
          <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
            <h2 className="text-2xl font-semibold mb-6 text-gray-700">Candidatos</h2>
            <ul className="divide-y divide-gray-300">
              {participants.map((p: Participant, idx: number) => {
                const percent = totalVotes > 0n
                  ? Number((BigInt(p.voteCount) * 100n) / totalVotes)
                  : 0;

                return (
                  <li key={idx} className="py-3 flex items-center space-x-3">
                    <img
                      src={p.imageURL}
                      alt={`${p.name} logo`}
                      className="w-10 h-10 object-contain rounded"
                    />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-gray-900 truncate">
                          {p.name}
                        </h3>
                        <button
                          onClick={() => setSelectedParticipant(p)}
                          className="text-xs text-white bg-blue-600 hover:bg-blue-700 rounded px-2 py-0.5"
                        >
                          Ver proposta
                        </button>
                      </div>

                      <div className="flex items-center justify-between mt-1">
                        <span className="text-sm font-medium text-gray-900">
                          {p.voteCount.toString()} votos ({percent}%)
                        </span>
                        <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden ml-4 flex-shrink-0">
                          <div
                            className="h-full bg-blue-500 transition-all duration-500"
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
            <h2 className="text-2xl font-semibold mb-6 text-gray-700">Distribuição de Votos</h2>
            <VotePieChart
              data={participants.map((p: Participant) => ({
                name: p.name,
                value: Number(p.voteCount),
              }))}
            />
          </div>
        </div>
      </div>

      {/* Modal */}
      {selectedParticipant && (
        <Transition
          appear
          show={true}
          as={Fragment}
          enter="transition-opacity duration-200"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="transition-opacity duration-150"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <Dialog
            as="div"
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onClose={() => setSelectedParticipant(null)} // closes on outside click or ESC
          >
            {/* Backdrop */}
            <div className="fixed inset-0 bg-black/20 backdrop-blur-sm" aria-hidden="true" />

            <Transition
              as={Fragment}
              appear
              show={true}
              enter="transition-all ease-out duration-200"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="transition-all ease-in duration-150"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 text-left shadow-xl">
                <Dialog.Title className="text-xl font-semibold text-gray-900">
                  {selectedParticipant.name}
                </Dialog.Title>

                <div className="mt-4">
                  <img
                    src={selectedParticipant.imageURL}
                    alt={selectedParticipant.name}
                    className="w-full h-48 object-contain rounded-md mb-4"
                  />
                  <p className="text-sm text-gray-700 whitespace-pre-line">
                    {selectedParticipant.proposal}
                  </p>
                </div>

                <div className="mt-6 flex justify-end">
                  <button
                    type="button"
                    className="inline-flex justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                    onClick={() => setSelectedParticipant(null)}
                  >
                    Fechar
                  </button>
                </div>
              </Dialog.Panel>
            </Transition>
          </Dialog>
        </Transition>
      )}
    </div>
  );
}
