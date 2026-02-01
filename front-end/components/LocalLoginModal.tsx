'use client';

import { Fragment, useState } from 'react';
import { Dialog, DialogPanel, DialogTitle, Transition } from '@headlessui/react';
import { useRouter } from 'next/navigation';

interface Props {
  onClose: () => void;
}

export default function LocalLoginModal({ onClose }: Props) {
  const router = useRouter();

  const [form, setForm] = useState({
    nome: '',
    nif: '',
    nic: '',
    dataNascimento: '',
  });

  async function submit() {
    const res = await fetch('/api/auth/local/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });

    if (res.ok) {
      router.replace('/dashboard');
    }
  }

  return (
    <Transition appear show as={Fragment}>
      <Dialog
        as="div"
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        onClose={onClose}
      >
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm" />

        <DialogPanel className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
          <DialogTitle className="text-xl font-semibold text-gray-900">
            Login Local (Simulação AMA)
          </DialogTitle>

          <div className="mt-4 space-y-3">
            <input
            placeholder="Nome completo"
            className="w-full rounded border px-3 py-2 text-gray-900 placeholder:text-gray-500"
            value={form.nome}
            onChange={(e) => setForm({ ...form, nome: e.target.value })}
            />

            <input
            placeholder="NIF"
            className="w-full rounded border px-3 py-2 text-gray-900 placeholder:text-gray-500"
            value={form.nif}
            onChange={(e) => setForm({ ...form, nif: e.target.value })}
            />

            <input
            placeholder="NIC"
            className="w-full rounded border px-3 py-2 text-gray-900 placeholder:text-gray-500"
            value={form.nic}
            onChange={(e) => setForm({ ...form, nic: e.target.value })}
            />

            <input
            type="date"
            className="w-full rounded border px-3 py-2 text-gray-900 placeholder:text-gray-500"
            value={form.dataNascimento}
            onChange={(e) =>
                setForm({ ...form, dataNascimento: e.target.value })
            }
            />

          </div>

          <div className="mt-6 flex justify-end gap-3">
            <button
              onClick={onClose}
              className="rounded border px-4 py-2 text-gray-700 hover:bg-gray-100 cursor-pointer"
            >
              Cancelar
            </button>

            <button
              onClick={submit}
              className="rounded bg-green-700 px-4 py-2 text-white hover:bg-green-800 cursor-pointer"
            >
              Entrar
            </button>
          </div>
        </DialogPanel>
      </Dialog>
    </Transition>
  );
}
