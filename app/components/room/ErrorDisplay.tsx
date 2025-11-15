'use client';

import { FaExclamationCircle } from 'react-icons/fa';
import { useRouter } from 'next/navigation';

interface ErrorDisplayProps {
  error: string;
  onRetry: () => void;
}

export default function ErrorDisplay({ error, onRetry }: ErrorDisplayProps) {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center p-4">
      <div className="bg-gray-800 rounded-2xl p-6 sm:p-8 max-w-md w-full space-y-4">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center mx-auto">
            <FaExclamationCircle className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-xl font-bold">Permission Required</h2>
          <p className="text-gray-300 text-sm">{error}</p>
        </div>
        <div className="space-y-2 pt-4">
          <button
            onClick={onRetry}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-4 rounded-lg font-semibold transition"
          >
            Try Again
          </button>
          <button
            onClick={() => router.push('/')}
            className="w-full bg-gray-700 hover:bg-gray-600 text-white py-3 px-4 rounded-lg font-semibold transition"
          >
            Go Back
          </button>
        </div>
      </div>
    </div>
  );
}

