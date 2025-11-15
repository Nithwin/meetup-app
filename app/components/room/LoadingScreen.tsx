'use client';

export default function LoadingScreen() {
  return (
    <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center p-4">
      <div className="text-center space-y-4 max-w-md">
        <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
        <h2 className="text-xl font-semibold">Requesting camera and microphone access...</h2>
        <p className="text-gray-400 text-sm">Please allow permissions when prompted</p>
      </div>
    </div>
  );
}

