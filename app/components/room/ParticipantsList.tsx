'use client';

import { FaTimes, FaMicrophone, FaMicrophoneSlash, FaVideo, FaVideoSlash } from 'react-icons/fa';

interface Participant {
  id: string;
  name: string;
  isAudioEnabled?: boolean;
  isVideoEnabled?: boolean;
}

interface ParticipantsListProps {
  isOpen: boolean;
  onClose: () => void;
  participants: Participant[];
  currentUserId: string;
}

export default function ParticipantsList({
  isOpen,
  onClose,
  participants,
  currentUserId,
}: ParticipantsListProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed right-0 top-0 h-full w-full sm:w-80 bg-gray-800 z-50 flex flex-col shadow-2xl">
      {/* Header */}
      <div className="bg-gray-900 px-4 py-3 flex items-center justify-between border-b border-gray-700">
        <h2 className="text-lg font-semibold text-white">
          Participants ({participants.length})
        </h2>
        <button
          onClick={onClose}
          className="p-2 hover:bg-gray-700 rounded-full transition"
          title="Close participants"
        >
          <FaTimes className="w-5 h-5 text-gray-300" />
        </button>
      </div>

      {/* Participants List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {participants.length === 0 ? (
          <div className="text-center text-gray-400 mt-8">
            <p>No participants</p>
          </div>
        ) : (
          participants.map((participant) => {
            const isCurrentUser = participant.id === currentUserId;
            return (
              <div
                key={participant.id}
                className="bg-gray-700 rounded-lg px-4 py-3 flex items-center justify-between"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-semibold">
                      {participant.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-white font-medium truncate">
                      {participant.name}
                      {isCurrentUser && (
                        <span className="text-gray-400 text-sm ml-2">(You)</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {participant.isAudioEnabled !== undefined && (
                    <div className="p-1.5 rounded">
                      {participant.isAudioEnabled ? (
                        <FaMicrophone className="w-4 h-4 text-green-400" />
                      ) : (
                        <FaMicrophoneSlash className="w-4 h-4 text-red-400" />
                      )}
                    </div>
                  )}
                  {participant.isVideoEnabled !== undefined && (
                    <div className="p-1.5 rounded">
                      {participant.isVideoEnabled ? (
                        <FaVideo className="w-4 h-4 text-green-400" />
                      ) : (
                        <FaVideoSlash className="w-4 h-4 text-red-400" />
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

