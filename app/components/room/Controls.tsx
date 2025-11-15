'use client';

import {
  FaMicrophone,
  FaMicrophoneSlash,
  FaVideo,
  FaVideoSlash,
  FaDesktop,
  FaPhoneSlash,
  FaExpand,
  FaCompress,
  FaVolumeUp,
  FaVolumeMute,
  FaComments,
  FaSmile,
  FaUsers,
} from 'react-icons/fa';

interface ControlsProps {
  isAudioEnabled: boolean;
  isVideoEnabled: boolean;
  isScreenSharing: boolean;
  isPushToTalk: boolean;
  isPushingToTalk: boolean;
  isFullscreen: boolean;
  isSpeakerEnabled: boolean;
  isChatOpen: boolean;
  isParticipantsOpen: boolean;
  onToggleAudio: () => void;
  onToggleVideo: () => void;
  onToggleScreenShare: () => void;
  onTogglePushToTalk: () => void;
  onPushToTalkStart: () => void;
  onPushToTalkEnd: () => void;
  onToggleSpeaker: () => void;
  onToggleFullscreen: () => void;
  onToggleChat: () => void;
  onToggleParticipants: () => void;
  onShowReactions: () => void;
  onLeaveRoom: () => void;
}

export default function Controls({
  isAudioEnabled,
  isVideoEnabled,
  isScreenSharing,
  isPushToTalk,
  isPushingToTalk,
  isFullscreen,
  isSpeakerEnabled,
  isChatOpen,
  isParticipantsOpen,
  onToggleAudio,
  onToggleVideo,
  onToggleScreenShare,
  onTogglePushToTalk,
  onPushToTalkStart,
  onPushToTalkEnd,
  onToggleSpeaker,
  onToggleFullscreen,
  onToggleChat,
  onToggleParticipants,
  onShowReactions,
  onLeaveRoom,
}: ControlsProps) {
  return (
    <div className="fixed bottom-4 sm:bottom-8 left-1/2 transform -translate-x-1/2 z-40">
      <div className="bg-gray-800/95 backdrop-blur-sm rounded-full px-3 sm:px-6 py-2 sm:py-3 flex gap-2 sm:gap-4 items-center shadow-2xl flex-wrap justify-center">
        {/* Microphone Button */}
        {isPushToTalk ? (
          <button
            onMouseDown={onPushToTalkStart}
            onMouseUp={onPushToTalkEnd}
            onMouseLeave={onPushToTalkEnd}
            onTouchStart={onPushToTalkStart}
            onTouchEnd={onPushToTalkEnd}
            className={`p-2 sm:p-3 rounded-full transition ${
              isPushingToTalk
                ? 'bg-green-600 hover:bg-green-700 animate-pulse'
                : 'bg-gray-700 hover:bg-gray-600'
            }`}
            title="Hold to speak"
          >
            <FaMicrophone className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        ) : (
          <button
            onClick={onToggleAudio}
            className={`p-2 sm:p-3 rounded-full transition ${
              isAudioEnabled
                ? 'bg-gray-700 hover:bg-gray-600'
                : 'bg-red-600 hover:bg-red-700'
            }`}
            title={isAudioEnabled ? 'Mute microphone' : 'Unmute microphone'}
          >
            {isAudioEnabled ? (
              <FaMicrophone className="w-5 h-5 sm:w-6 sm:h-6" />
            ) : (
              <FaMicrophoneSlash className="w-5 h-5 sm:w-6 sm:h-6" />
            )}
          </button>
        )}

        {/* Speaker Button */}
        <button
          onClick={onToggleSpeaker}
          className={`p-2 sm:p-3 rounded-full transition ${
            isSpeakerEnabled
              ? 'bg-gray-700 hover:bg-gray-600'
              : 'bg-red-600 hover:bg-red-700'
          }`}
          title={isSpeakerEnabled ? 'Mute speaker' : 'Unmute speaker'}
        >
          {isSpeakerEnabled ? (
            <FaVolumeUp className="w-5 h-5 sm:w-6 sm:h-6" />
          ) : (
            <FaVolumeMute className="w-5 h-5 sm:w-6 sm:h-6" />
          )}
        </button>

        <button
          onClick={onToggleVideo}
          className={`p-2 sm:p-3 rounded-full transition ${
            isVideoEnabled
              ? 'bg-gray-700 hover:bg-gray-600'
              : 'bg-red-600 hover:bg-red-700'
          }`}
          title={isVideoEnabled ? 'Turn off camera' : 'Turn on camera'}
        >
          {isVideoEnabled ? (
            <FaVideo className="w-5 h-5 sm:w-6 sm:h-6" />
          ) : (
            <FaVideoSlash className="w-5 h-5 sm:w-6 sm:h-6" />
          )}
        </button>

        <button
          onClick={onToggleScreenShare}
          className={`p-2 sm:p-3 rounded-full transition ${
            isScreenSharing
              ? 'bg-blue-600 hover:bg-blue-700'
              : 'bg-gray-700 hover:bg-gray-600'
          }`}
          title="Share screen"
        >
          <FaDesktop className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>

        <button
          onClick={onToggleParticipants}
          className={`p-2 sm:p-3 rounded-full transition ${
            isParticipantsOpen
              ? 'bg-blue-600 hover:bg-blue-700'
              : 'bg-gray-700 hover:bg-gray-600'
          }`}
          title="Participants"
        >
          <FaUsers className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>

        <button
          onClick={onToggleChat}
          className={`p-2 sm:p-3 rounded-full transition ${
            isChatOpen
              ? 'bg-blue-600 hover:bg-blue-700'
              : 'bg-gray-700 hover:bg-gray-600'
          }`}
          title="Chat"
        >
          <FaComments className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>

        <button
          onClick={onShowReactions}
          className="p-2 sm:p-3 rounded-full bg-gray-700 hover:bg-gray-600 transition"
          title="Send reaction"
        >
          <FaSmile className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>

        <button
          onClick={onToggleFullscreen}
          className="p-2 sm:p-3 rounded-full bg-gray-700 hover:bg-gray-600 transition"
          title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
        >
          {isFullscreen ? (
            <FaCompress className="w-5 h-5 sm:w-6 sm:h-6" />
          ) : (
            <FaExpand className="w-5 h-5 sm:w-6 sm:h-6" />
          )}
        </button>

        <button
          onClick={onLeaveRoom}
          className="p-2 sm:p-3 rounded-full bg-red-600 hover:bg-red-700 transition"
          title="Leave room"
        >
          <FaPhoneSlash className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>
      </div>
    </div>
  );
}

