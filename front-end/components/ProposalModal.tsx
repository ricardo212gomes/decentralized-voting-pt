'use client';

import { Fragment } from 'react';
import Image from 'next/image';
import { Dialog, DialogPanel, DialogTitle, Transition } from '@headlessui/react';
import { Candidate } from '@/lib/candidateMeta';

interface ProposalModalProps {
  candidate: Candidate | null;
  onClose: () => void;
}

export default function ProposalModal({ candidate, onClose }: ProposalModalProps) {
  if (!candidate) return null;

  return (
    <Transition appear show={true} as={Fragment}>
      <Dialog
        as="div"
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        onClose={onClose}
      >
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm" aria-hidden="true" />

        <DialogPanel
          className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 text-left shadow-xl transition-all duration-200 ease-out scale-100 opacity-100"
        >
          <DialogTitle className="text-xl font-semibold text-gray-900">
            {candidate.name}
          </DialogTitle>

          <div className="mt-4">
            <Image
              src={candidate.imageSrc}
              alt={candidate.name}
              width={320}
              height={192}
              className="w-full h-48 object-contain rounded-md mb-4"
            />
            <p className="text-sm text-gray-700 whitespace-pre-line">
              {candidate.proposal}
            </p>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              className="inline-flex justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 cursor-pointer"
              onClick={onClose}
            >
              Fechar
            </button>
          </div>
        </DialogPanel>
      </Dialog>
    </Transition>
  );
}
