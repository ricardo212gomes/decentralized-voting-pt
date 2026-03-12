'use client';

import React from 'react';
import { ClipLoader } from 'react-spinners';

interface LoadingProps {
  message?: string;
}

const Loading: React.FC<LoadingProps> = ({ message = 'A carregar...' }) => (
  <div
    className="min-h-screen flex flex-col items-center justify-center px-6 sm:px-10"
    style={{ backgroundColor: '#F2F0EC' }}
    role="status"
    aria-live="polite"
    aria-busy="true"
  >
    <ClipLoader size={50} color="#166534" loading={true} />
    <p className="mt-4 text-lg font-serif text-green-900 text-center">{message}</p>
  </div>
);

export default Loading;
