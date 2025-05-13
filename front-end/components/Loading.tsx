import React from 'react';
import { ClipLoader } from 'react-spinners'; // You can choose other loaders like DotLoader, RingLoader, etc.

interface LoadingProps {
  message?: string;
}

const Loading: React.FC<LoadingProps> = ({ message = 'Loading...' }) => (
  <div className="flex flex-col items-center justify-center space-y-2">
    <ClipLoader size={50} color="#0000FF" loading={true} />
    <p className="text-lg text-gray-700">{message}</p>
  </div>
);

export default Loading;
