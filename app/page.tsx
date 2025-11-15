'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import ErrorToast from './components/ErrorToast';

export default function Home() {
  const [roomId, setRoomId] = useState('');
  const [userName, setUserName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const createRoom = () => {
    try {
      setIsLoading(true);
      const newRoomId = Math.random().toString(36).substring(2, 9);
      if (userName.trim()) {
        router.push(`/room/${newRoomId}?name=${encodeURIComponent(userName)}`);
      } else {
        router.push(`/room/${newRoomId}`);
      }
    } catch (err) {
      setError('Failed to create room. Please try again.');
      setIsLoading(false);
    }
  };

  const joinRoom = () => {
    try {
      if (!roomId.trim()) {
        setError('Please enter a room ID');
        return;
      }
      setIsLoading(true);
      // Normalize room ID to lowercase for case-insensitive matching
      const normalizedRoomId = roomId.trim().toLowerCase();
      if (userName.trim()) {
        router.push(`/room/${normalizedRoomId}?name=${encodeURIComponent(userName)}`);
      } else {
        router.push(`/room/${normalizedRoomId}`);
      }
    } catch (err) {
      setError('Failed to join room. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 via-purple-50 to-pink-50 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="max-w-md w-full bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl p-6 sm:p-8 lg:p-10 space-y-6 sm:space-y-8 border border-white/20">
          {/* Header */}
          <div className="text-center space-y-3 sm:space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl shadow-lg mb-2">
              <svg className="w-8 h-8 sm:w-10 sm:h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
              Video Meet
            </h1>
            <p className="text-gray-600 text-sm sm:text-base">Connect with your team instantly</p>
          </div>

          {/* Form */}
          <div className="space-y-4 sm:space-y-5">
            <div>
              <label htmlFor="userName" className="block text-sm font-semibold text-gray-700 mb-2">
                Your Name <span className="text-gray-400 font-normal">(Optional)</span>
              </label>
              <input
                id="userName"
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="Enter your name"
                maxLength={30}
                className="w-full px-4 py-3 sm:py-3.5 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-white/50 backdrop-blur-sm text-gray-800 placeholder-gray-400"
                disabled={isLoading}
              />
            </div>

            <div className="space-y-4">
              <button
                onClick={createRoom}
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 text-white py-3.5 sm:py-4 px-6 rounded-xl font-semibold hover:from-blue-700 hover:via-purple-700 hover:to-pink-700 transition-all transform hover:scale-[1.02] active:scale-[0.98] shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2 text-sm sm:text-base"
              >
                {isLoading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Creating...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Create New Meeting
                  </>
                )}
              </button>

              <div className="relative my-4 sm:my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-3 bg-white/80 text-gray-500 font-medium">or</span>
                </div>
              </div>

              <div>
                <label htmlFor="roomId" className="block text-sm font-semibold text-gray-700 mb-2">
                  Join with Room ID
                </label>
                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                  <input
                    id="roomId"
                    type="text"
                    value={roomId}
                    onChange={(e) => setRoomId(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && !isLoading && joinRoom()}
                    placeholder="Enter room ID"
                    maxLength={20}
                    className="flex-1 px-4 py-3 sm:py-3.5 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-white/50 backdrop-blur-sm text-gray-800 placeholder-gray-400"
                    disabled={isLoading}
                  />
                  <button
                    onClick={joinRoom}
                    disabled={!roomId.trim() || isLoading}
                    className="px-6 sm:px-8 py-3 sm:py-3.5 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-all transform hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-lg hover:shadow-xl flex items-center justify-center gap-2 text-sm sm:text-base whitespace-nowrap"
                  >
                    {isLoading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span className="hidden sm:inline">Joining...</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                        </svg>
                        <span>Join</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Info */}
          <div className="text-center text-xs sm:text-sm text-gray-500 pt-4 sm:pt-6 border-t border-gray-200">
            <p className="flex items-center justify-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Share the room ID with others on your network to join
            </p>
          </div>
        </div>
      </div>

      {error && (
        <ErrorToast
          message={error}
          onClose={() => setError(null)}
        />
      )}
    </>
  );
}
