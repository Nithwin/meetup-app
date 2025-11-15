'use client';

interface ConnectionStatusProps {
  isConnected: boolean;
  isConnecting: boolean;
}

export default function ConnectionStatus({ isConnected, isConnecting }: ConnectionStatusProps) {
  if (isConnecting) {
    return (
      <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50">
        <div className="bg-yellow-500 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2 text-sm">
          <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
          <span>Connecting...</span>
        </div>
      </div>
    );
  }

  if (!isConnected) {
    return (
      <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50">
        <div className="bg-red-500 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2 text-sm">
          <div className="w-2 h-2 bg-white rounded-full"></div>
          <span>Disconnected</span>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50">
      <div className="bg-green-500 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2 text-sm">
        <div className="w-2 h-2 bg-white rounded-full"></div>
        <span>Connected</span>
      </div>
    </div>
  );
}

