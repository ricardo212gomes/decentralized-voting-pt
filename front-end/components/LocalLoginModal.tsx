'use client';

import { Fragment, useState } from 'react';
import { Dialog, DialogPanel, DialogTitle, Transition } from '@headlessui/react';
import { useRouter } from 'next/navigation';

interface Props {
  onClose: () => void;
}

const LOCAL_LOGIN_ERRORS: Record<string, string> = {
  invalid_json: 'O pedido enviado é inválido.',
  missing_fields: 'Preencha todos os campos obrigatórios.',
  invalid_birthdate: 'A data de nascimento introduzida é inválida.',
  missing_jwt_secret: 'A aplicação não está configurada para iniciar sessão.',
};

export default function LocalLoginModal({ onClose }: Props) {
  const router = useRouter();

  const [form, setForm] = useState({
    nome: '',
    nif: '',
    nic: '',
    dataNascimento: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isFormValid =
    form.nome.trim().length > 0 &&
    form.nif.trim().length > 0 &&
    form.nic.trim().length > 0 &&
    form.dataNascimento.trim().length > 0;

  async function submit() {
    if (!isFormValid) {
      setError('Preencha todos os campos.');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/auth/local/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(
          data.error
            ? LOCAL_LOGIN_ERRORS[data.error] ?? 'Não foi possível iniciar sessão.'
            : 'Não foi possível iniciar sessão.'
        );
        return;
      }

      router.replace('/dashboard');
    } catch {
      setError('Não foi possível iniciar sessão.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Transition appear show as={Fragment}>
      <Dialog
        as="div"
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        onClose={onClose}
      >
        <div
          className="fixed inset-0 bg-black/20 backdrop-blur-sm"
          aria-hidden="true"
        />

        <DialogPanel className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
          <DialogTitle className="text-xl font-semibold text-gray-900">
            Login Local (Simulação AMA)
          </DialogTitle>

          <form
            className="mt-4"
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}
          >
            <div className="space-y-3">
              <input
                placeholder="Nome completo"
                autoComplete="name"
                autoFocus
                className="w-full rounded border px-3 py-2 text-gray-900 placeholder:text-gray-500"
                value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
              />

              <input
                placeholder="NIF"
                inputMode="numeric"
                autoComplete="off"
                className="w-full rounded border px-3 py-2 text-gray-900 placeholder:text-gray-500"
                value={form.nif}
                onChange={(e) => setForm({ ...form, nif: e.target.value })}
              />

              <input
                placeholder="NIC"
                inputMode="numeric"
                autoComplete="off"
                className="w-full rounded border px-3 py-2 text-gray-900 placeholder:text-gray-500"
                value={form.nic}
                onChange={(e) => setForm({ ...form, nic: e.target.value })}
              />

              <input
                type="date"
                autoComplete="bday"
                className="w-full rounded border px-3 py-2 text-gray-900 placeholder:text-gray-500"
                value={form.dataNascimento}
                onChange={(e) =>
                  setForm({ ...form, dataNascimento: e.target.value })
                }
              />
            </div>

            {error && (
              <p className="mt-3 text-sm text-red-600">{error}</p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded border px-4 py-2 text-gray-700 hover:bg-gray-100 cursor-pointer"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={!isFormValid || isSubmitting}
                className="rounded bg-green-700 px-4 py-2 text-white hover:bg-green-800 cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? 'A entrar...' : 'Entrar'}
              </button>
            </div>
          </form>
        </DialogPanel>
      </Dialog>
    </Transition>
  );
}
