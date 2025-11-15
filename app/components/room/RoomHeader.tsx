'use client';

import { FaCopy, FaCheck } from 'react-icons/fa';

interface RoomHeaderProps {
  roomId: string;
  userName: string;
  roomIdCopied: boolean;
  onCopyRoomId: () => void;
  onLeaveRoom: () => void;
}

export default function RoomHeader({
  roomId,
  userName,
  roomIdCopied,
  onCopyRoomId,
  onLeaveRoom,
}: RoomHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-3 sm:gap-2">
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <h1 className="text-xl sm:text-2xl font-bold truncate">Room: {roomId}</h1>
          <button
            onClick={onCopyRoomId}
            className="px-2 sm:px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded-lg transition text-xs sm:text-sm whitespace-nowrap flex items-center gap-1"
            title="Copy room ID"
          >
            {roomIdCopied ? (
              <>
                <FaCheck className="w-3 h-3" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <FaCopy className="w-3 h-3" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
        <p className="text-gray-400 text-sm sm:text-base truncate">You: {userName}</p>
      </div>
      <button
        onClick={onLeaveRoom}
        className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg transition text-sm sm:text-base whitespace-nowrap w-full sm:w-auto"
      >
        Leave Room
      </button>
    </div>
  );
}

