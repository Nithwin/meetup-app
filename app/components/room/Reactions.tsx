'use client';

import { useEffect, useState, useRef } from 'react';

interface Reaction {
  id: string;
  userId: string;
  userName: string;
  emoji: string;
  timestamp: Date;
}

interface ReactionsProps {
  onSendReaction: (emoji: string) => void;
  reactions: Reaction[];
}

const REACTION_EMOJIS = [
  { emoji: '👍', label: 'Thumbs Up' },
  { emoji: '❤️', label: 'Heart' },
  { emoji: '😂', label: 'Laugh' },
  { emoji: '👏', label: 'Clap' },
  { emoji: '😊', label: 'Smile' },
  { emoji: '🔥', label: 'Fire' },
  { emoji: '🎉', label: 'Party' },
  { emoji: '💯', label: '100' },
];

export default function Reactions({ onSendReaction, reactions }: ReactionsProps) {
  const [showPicker, setShowPicker] = useState(false);
  const [displayedReactions, setDisplayedReactions] = useState<Reaction[]>([]);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleShowPicker = () => {
      setShowPicker(true);
    };
    window.addEventListener('show-reactions-picker', handleShowPicker);
    return () => window.removeEventListener('show-reactions-picker', handleShowPicker);
  }, []);

  useEffect(() => {
    // Show reactions for 3 seconds
    if (reactions.length > 0) {
      setDisplayedReactions(reactions);
      const timer = setTimeout(() => {
        setDisplayedReactions((prev) => prev.filter((r) => 
          Date.now() - r.timestamp.getTime() < 3000
        ));
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [reactions]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        setShowPicker(false);
      }
    };

    if (showPicker) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showPicker]);

  return (
    <>
      {/* Reaction Picker */}
      {showPicker && (
        <div 
          ref={pickerRef}
          className="fixed bottom-20 left-1/2 transform -translate-x-1/2 z-50 bg-gray-800 rounded-full px-4 py-3 shadow-2xl flex gap-3 items-center"
        >
          {REACTION_EMOJIS.map(({ emoji, label }) => (
            <button
              key={emoji}
              onClick={() => {
                onSendReaction(emoji);
                setShowPicker(false);
              }}
              className="p-2 hover:bg-gray-700 rounded-full transition text-2xl hover:scale-125"
              title={label}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {/* Display Reactions */}
      <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-40 pointer-events-none">
        <div className="flex flex-wrap gap-2 justify-center max-w-md">
          {displayedReactions.map((reaction) => (
            <div
              key={reaction.id}
              className="bg-gray-800/90 backdrop-blur-sm px-3 py-2 rounded-full flex items-center gap-2 animate-bounce"
            >
              <span className="text-2xl">{reaction.emoji}</span>
              <span className="text-sm text-white">{reaction.userName}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

