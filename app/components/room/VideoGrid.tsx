'use client';

import { RefObject } from 'react';
import VideoPlayer from './VideoPlayer';
import PeerVideo from './PeerVideo';

interface PeerData {
  peer: any;
  userId: string;
  userName: string;
  stream?: MediaStream;
}

interface VideoGridProps {
  myStream: MediaStream | null;
  myUserName: string;
  isVideoEnabled: boolean;
  peers: Map<string, PeerData>;
  videoGridRef?: RefObject<HTMLDivElement | null>;
}

export default function VideoGrid({
  myStream,
  myUserName,
  isVideoEnabled,
  peers,
  videoGridRef,
}: VideoGridProps) {
  return (
    <div 
      ref={videoGridRef}
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 mb-20 sm:mb-4"
    >
      <VideoPlayer
        stream={myStream}
        userName={myUserName}
        isVideoEnabled={isVideoEnabled}
        isLocal={true}
      />
      {Array.from(peers.values()).map((peerData) => (
        <PeerVideo key={peerData.userId} peerData={peerData} />
      ))}
    </div>
  );
}

