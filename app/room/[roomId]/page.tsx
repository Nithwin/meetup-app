'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import io, { Socket } from 'socket.io-client';
import Peer from 'simple-peer';
import ErrorToast from '../../components/ErrorToast';
import RoomHeader from '../../components/room/RoomHeader';
import VideoGrid from '../../components/room/VideoGrid';
import Controls from '../../components/room/Controls';
import LoadingScreen from '../../components/room/LoadingScreen';
import ErrorDisplay from '../../components/room/ErrorDisplay';
import Chat from '../../components/room/Chat';
import Reactions from '../../components/room/Reactions';
import ParticipantsList from '../../components/room/ParticipantsList';

interface PeerData {
  peer: Peer.Instance;
  userId: string;
  userName: string;
  stream?: MediaStream;
}

export default function RoomPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  // Normalize room ID to lowercase for case-insensitive matching
  const roomId = (params.roomId as string)?.toLowerCase() || '';
  const userName = searchParams.get('name') || 'Anonymous';

  const [socket, setSocket] = useState<Socket | null>(null);
  const [peers, setPeers] = useState<Map<string, PeerData>>(new Map());
  const [myStream, setMyStream] = useState<MediaStream | null>(null);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [participants, setParticipants] = useState<Array<{ id: string; name: string }>>([]);
  const [roomIdCopied, setRoomIdCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasPermission, setHasPermission] = useState(false);
  const [isPushToTalk, setIsPushToTalk] = useState(false);
  const [isPushingToTalk, setIsPushingToTalk] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isSpeakerEnabled, setIsSpeakerEnabled] = useState(true);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isParticipantsOpen, setIsParticipantsOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<Array<{
    id: string;
    userId: string;
    userName: string;
    message: string;
    timestamp: Date;
  }>>([]);
  const [reactions, setReactions] = useState<Array<{
    id: string;
    userId: string;
    userName: string;
    emoji: string;
    timestamp: Date;
  }>>([]);

  const myVideoRef = useRef<HTMLVideoElement>(null);
  const peersRef = useRef<Map<string, PeerData>>(new Map());
  const socketRef = useRef<Socket | null>(null);
  const myUserId = useRef<string>(Math.random().toString(36).substring(2, 9));
  const cleanupRef = useRef<(() => void) | null>(null);
  const videoGridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const initSocket = async () => {
      // Check for mediaDevices support first
      if (typeof navigator === 'undefined' || !navigator.mediaDevices) {
        setError('Your browser does not support video calling. Please use a modern browser like Chrome, Firefox, Edge, or Safari.');
        setIsLoading(false);
        setHasPermission(false);
        return;
      }

      // Check if we're in a secure context
      // Browsers require HTTPS for getUserMedia on IP addresses (except localhost)
      const isSecureContext = typeof window !== 'undefined' && 
        (window.isSecureContext || 
         window.location.protocol === 'https:' || 
         window.location.hostname === 'localhost' || 
         window.location.hostname === '127.0.0.1');

      const isLocalNetworkIP = typeof window !== 'undefined' &&
        (window.location.hostname.startsWith('192.168.') ||
         window.location.hostname.startsWith('10.') ||
         window.location.hostname.startsWith('172.'));

      // Warn but don't block - let getUserMedia try and show proper error
      if (isLocalNetworkIP && !isSecureContext) {
        console.warn('Accessing via local network IP without HTTPS. getUserMedia may be blocked by browser.');
      }

      const socketUrl = typeof window !== 'undefined' 
        ? window.location.origin 
        : (process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3000');
      const socketInstance = io(socketUrl);
      console.log('Socket instance created, connecting to:', socketUrl);
      
      socketRef.current = socketInstance;
      setSocket(socketInstance);
      
      socketInstance.on('connect', () => {
        console.log('Socket connected! Socket ID:', socketInstance.id);
      });
      
      socketInstance.on('disconnect', () => {
        console.log('Socket disconnected');
      });

      // Set up chat and reaction listeners IMMEDIATELY when socket is created
      // Chat events - only add messages from other users (not our own)
      socketInstance.on('chat-message', (userId: string, userName: string, message: string, timestamp: string) => {
        console.log('Received chat message:', { userId, userName, message, myUserId: myUserId.current, userIdType: typeof userId, myUserIdType: typeof myUserId.current });
        // Only add if it's not from us (we already added it locally)
        if (String(userId) !== String(myUserId.current)) {
          console.log('Adding chat message from other user');
          setChatMessages((prev) => {
            const newMessages = [
              ...prev,
              {
                id: `${userId}-${Date.now()}`,
                userId,
                userName,
                message,
                timestamp: new Date(timestamp),
              },
            ];
            console.log('Updated chat messages, total:', newMessages.length);
            return newMessages;
          });
        } else {
          console.log('Ignoring own chat message (already added locally)');
        }
      });

      // Reaction events - only add reactions from other users (not our own)
      socketInstance.on('reaction', (userId: string, userName: string, emoji: string, timestamp: string) => {
        console.log('Received reaction:', { userId, userName, emoji, myUserId: myUserId.current });
        // Only add if it's not from us (we already added it locally)
        if (String(userId) !== String(myUserId.current)) {
          console.log('Adding reaction from other user');
          setReactions((prev) => [
            ...prev,
            {
              id: `${userId}-${Date.now()}`,
              userId,
              userName,
              emoji,
              timestamp: new Date(timestamp),
            },
          ]);
        } else {
          console.log('Ignoring own reaction (already added locally)');
        }
      });

      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      };

      try {
        let stream: MediaStream;
        
        // Try to get user media - this will trigger the browser permission prompt
        if (!navigator.mediaDevices.getUserMedia) {
          throw new Error('getUserMedia is not supported in this browser');
        }

        try {
          stream = await navigator.mediaDevices.getUserMedia(constraints);
        } catch (videoError: any) {
          console.warn('Video access failed, trying audio only:', videoError);
          try {
            stream = await navigator.mediaDevices.getUserMedia({ 
              video: false, 
              audio: constraints.audio 
            });
            setIsVideoEnabled(false);
            setError('Camera access denied. You can still join with audio only.');
          } catch (audioError: any) {
            throw audioError;
          }
        }

        setMyStream(stream);
        setHasPermission(true);
        setIsLoading(false);
        
        if (myVideoRef.current) {
          myVideoRef.current.srcObject = stream;
        }

        socketInstance.emit('join-room', roomId, myUserId.current, userName);
        console.log('Joined room:', roomId, 'with userId:', myUserId.current, 'userName:', userName);

        // Handle existing users when joining
        socketInstance.on('existing-users', (users: Array<{ userId: string; userName: string }>) => {
          console.log('Existing users in room:', users);
          users.forEach(({ userId, userName }) => {
            if (userId !== myUserId.current && !peersRef.current.has(userId)) {
              setParticipants((prev) => [...prev, { id: userId, name: userName }]);
              // We are the initiator for existing users
              createPeer(userId, stream, true);
            }
          });
        });

        socketInstance.on('user-connected', (userId: string, name: string) => {
          console.log('User connected:', userId);
          if (userId !== myUserId.current && !peersRef.current.has(userId)) {
            setParticipants((prev) => [...prev, { id: userId, name }]);
            // We are the initiator when a new user joins
            createPeer(userId, stream, true);
          }
        });

        socketInstance.on('user-disconnected', (userId: string) => {
          console.log('User disconnected:', userId);
          setParticipants((prev) => prev.filter((p) => p.id !== userId));
          if (peersRef.current.has(userId)) {
            peersRef.current.get(userId)?.peer.destroy();
            peersRef.current.delete(userId);
            setPeers(new Map(peersRef.current));
          }
        });

        socketInstance.on('offer', (offer: any, userId: string) => {
          console.log('Received offer from:', userId);
          if (!peersRef.current.has(userId)) {
            // We are NOT the initiator when receiving an offer
            createPeer(userId, stream, false, offer);
          } else {
            // Peer already exists, just signal the offer
            const peerData = peersRef.current.get(userId);
            if (peerData) {
              peerData.peer.signal(offer);
            }
          }
        });

        socketInstance.on('answer', (answer: any, userId: string) => {
          const peerData = peersRef.current.get(userId);
          if (peerData) {
            peerData.peer.signal(answer);
          }
        });

        socketInstance.on('ice-candidate', (candidate: any, userId: string) => {
          const peerData = peersRef.current.get(userId);
          if (peerData) {
            peerData.peer.signal(candidate);
          }
        });

        socketInstance.on('connect_error', (err) => {
          console.error('Socket connection error:', err);
          setError('Connection error. Please check your network and try again.');
        });

      } catch (err: any) {
        console.error('Error accessing media devices:', err);
        setIsLoading(false);
        setHasPermission(false);
        
        let errorMessage = 'Unable to access camera and microphone. ';
        
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          errorMessage += 'Please allow camera and microphone permissions in your browser settings and refresh the page.';
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          errorMessage += 'No camera or microphone found. Please connect a device and try again.';
        } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
          errorMessage += 'Camera or microphone is already in use by another application.';
        } else if (err.name === 'OverconstrainedError' || err.name === 'ConstraintNotSatisfiedError') {
          errorMessage += 'Your device does not support the required video/audio settings.';
        } else if (err.name === 'SecurityError' || err.name === 'NotAllowedError') {
          const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
          if (hostname && hostname !== 'localhost' && hostname !== '127.0.0.1' && !hostname.includes('.')) {
            errorMessage += 'Camera/microphone access requires HTTPS when using IP addresses. ';
            errorMessage += 'Solutions: 1) Access via localhost on the server machine, 2) Set up HTTPS, or 3) Use Chrome with --unsafely-treat-insecure-origin-as-secure flag for development.';
          } else {
            errorMessage += 'Please allow camera and microphone permissions in your browser settings.';
          }
        } else if (err.name === 'TypeError' && err.message?.includes('getUserMedia')) {
          errorMessage += 'Your browser does not support getUserMedia. Please use a modern browser (Chrome, Firefox, Edge, or Safari).';
        } else {
          errorMessage += `Error: ${err.message || 'Unknown error occurred'}`;
        }
        
        setError(errorMessage);
      }

      const cleanup = () => {
        socketInstance.close();
      };
      cleanupRef.current = cleanup;
    };

    initSocket();

    return () => {
      if (cleanupRef.current) {
        cleanupRef.current();
      }
      if (socketRef.current) {
        socketRef.current.close();
      }
      if (myStream) {
        myStream.getTracks().forEach((track) => track.stop());
      }
      peersRef.current.forEach((peerData) => {
        peerData.peer.destroy();
        if (peerData.stream) {
          peerData.stream.getTracks().forEach((track) => track.stop());
        }
      });
    };
  }, [roomId, userName]);

  const createPeer = (userId: string, stream: MediaStream, initiator: boolean, offer?: any) => {
    const peer = new Peer({
      initiator,
      trickle: false,
      stream,
    });

    const peerData: PeerData = {
      peer,
      userId,
      userName: userName,
      stream: undefined,
    };

    peersRef.current.set(userId, peerData);
    setPeers(new Map(peersRef.current));

    peer.on('signal', (data) => {
      if (socketRef.current) {
        if (data.type === 'offer') {
          socketRef.current.emit('offer', roomId, data, myUserId.current);
        } else if (data.type === 'answer') {
          socketRef.current.emit('answer', roomId, data, myUserId.current);
        } else {
          socketRef.current.emit('ice-candidate', roomId, data, myUserId.current);
        }
      }
    });

    if (offer) {
      peer.signal(offer);
    }

    peer.on('stream', (remoteStream) => {
      peerData.stream = remoteStream;
      setPeers(new Map(peersRef.current));
    });

    peer.on('error', (err) => {
      console.error('Peer error:', err);
    });
  };

  const toggleVideo = () => {
    if (myStream) {
      const videoTrack = myStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !isVideoEnabled;
        setIsVideoEnabled(!isVideoEnabled);
      }
    }
  };

  const toggleAudio = () => {
    if (myStream) {
      const audioTrack = myStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !isAudioEnabled;
        setIsAudioEnabled(!isAudioEnabled);
      }
    }
  };

  const toggleSpeaker = () => {
    // Toggle speaker/audio output for remote participants
    setIsSpeakerEnabled(!isSpeakerEnabled);
    
    // Mute/unmute remote video elements (not your own)
    if (typeof document !== 'undefined') {
      const allVideos = document.querySelectorAll('video');
      allVideos.forEach((video) => {
        // Only mute remote videos, keep local video muted (to avoid echo)
        if (!video.muted || video !== myVideoRef.current) {
          // Mute remote participants' audio when speaker is off
          if (!isSpeakerEnabled) {
            video.muted = true;
          } else {
            // Unmute remote videos when speaker is on (but keep local muted)
            if (video !== myVideoRef.current) {
              video.muted = false;
            }
          }
        }
      });
    }
  };

  const sendChatMessage = (message: string) => {
    if (!message.trim()) return;
    
    if (!socketRef.current) {
      console.error('Socket not initialized');
      setError('Not connected to server. Please refresh the page.');
      return;
    }

    if (!socketRef.current.connected) {
      console.error('Socket not connected, current state:', socketRef.current.connected);
      setError('Not connected to server. Please refresh the page.');
      return;
    }

    const timestamp = new Date().toISOString();
    const messageId = `${myUserId.current}-${Date.now()}`;
    const messageToSend = message.trim();
    
    console.log('Sending chat message:', { 
      roomId, 
      userId: myUserId.current, 
      userName, 
      message: messageToSend,
      socketConnected: socketRef.current.connected 
    });
    
    // Add message to local state immediately for instant feedback
    setChatMessages((prev) => {
      const newMessages = [
        ...prev,
        {
          id: messageId,
          userId: myUserId.current,
          userName,
          message: messageToSend,
          timestamp: new Date(timestamp),
        },
      ];
      console.log('Added message to local state, total messages:', newMessages.length);
      return newMessages;
    });
    
    // Emit to server to broadcast to others
    try {
      socketRef.current.emit('chat-message', roomId, myUserId.current, userName, messageToSend);
      console.log('Chat message emitted to server');
    } catch (err) {
      console.error('Error sending chat message:', err);
      setError('Failed to send message. Please try again.');
    }
  };

  const sendReaction = (emoji: string) => {
    if (!socketRef.current || !socketRef.current.connected) {
      console.error('Socket not connected');
      setError('Not connected to server. Please refresh the page.');
      return;
    }

    const timestamp = new Date().toISOString();
    const reactionId = `${myUserId.current}-${Date.now()}`;
    
    // Add reaction to local state immediately
    setReactions((prev) => [
      ...prev,
      {
        id: reactionId,
        userId: myUserId.current,
        userName,
        emoji,
        timestamp: new Date(timestamp),
      },
    ]);
    
    // Emit to server to broadcast to others
    try {
      socketRef.current.emit('reaction', roomId, myUserId.current, userName, emoji);
      console.log('Reaction sent:', emoji);
    } catch (err) {
      console.error('Error sending reaction:', err);
      setError('Failed to send reaction. Please try again.');
    }
  };

  const handlePushToTalkStart = () => {
    if (myStream && !isAudioEnabled) {
      const audioTrack = myStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = true;
        setIsPushingToTalk(true);
      }
    }
  };

  const handlePushToTalkEnd = () => {
    if (myStream && isPushToTalk) {
      const audioTrack = myStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = false;
        setIsPushingToTalk(false);
      }
    }
  };

  const togglePushToTalk = () => {
    setIsPushToTalk(!isPushToTalk);
    if (!isPushToTalk) {
      if (myStream) {
        const audioTrack = myStream.getAudioTracks()[0];
        if (audioTrack) {
          audioTrack.enabled = false;
          setIsAudioEnabled(false);
        }
      }
    } else {
      if (myStream) {
        const audioTrack = myStream.getAudioTracks()[0];
        if (audioTrack) {
          audioTrack.enabled = true;
          setIsAudioEnabled(true);
          setIsPushingToTalk(false);
        }
      }
    }
  };

  const toggleScreenShare = async () => {
    if (!isScreenSharing) {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: { cursor: 'always' } as MediaTrackConstraints,
          audio: false,
        });

        const videoTrack = screenStream.getVideoTracks()[0];
        
        if (myStream) {
          const oldVideoTrack = myStream.getVideoTracks()[0];
          if (oldVideoTrack) {
            myStream.removeTrack(oldVideoTrack);
            oldVideoTrack.stop();
          }
          myStream.addTrack(videoTrack);
          if (myVideoRef.current) {
            myVideoRef.current.srcObject = myStream;
          }
        }

        peersRef.current.forEach((peerData) => {
          if (peerData.peer && (peerData.peer as any)._pc) {
            const pc = (peerData.peer as any)._pc as RTCPeerConnection;
            const senders = pc.getSenders();
            const videoSender = senders.find((s) =>
              s.track && s.track.kind === 'video'
            );
            if (videoSender && videoTrack) {
              videoSender.replaceTrack(videoTrack).catch((err) => {
                console.error('Error replacing track:', err);
              });
            }
          }
        });

        setIsScreenSharing(true);

        videoTrack.onended = async () => {
          try {
            const userStream = await navigator.mediaDevices.getUserMedia({ 
              video: true, 
              audio: true 
            });
            const newVideoTrack = userStream.getVideoTracks()[0];
            
            if (myStream) {
              const oldTrack = myStream.getVideoTracks()[0];
              if (oldTrack) {
                myStream.removeTrack(oldTrack);
                oldTrack.stop();
              }
              myStream.addTrack(newVideoTrack);
              if (myVideoRef.current) {
                myVideoRef.current.srcObject = myStream;
              }
            }

            peersRef.current.forEach((peerData) => {
              if (peerData.peer && (peerData.peer as any)._pc) {
                const pc = (peerData.peer as any)._pc as RTCPeerConnection;
                const senders = pc.getSenders();
                const videoSender = senders.find((s) =>
                  s.track && s.track.kind === 'video'
                );
                if (videoSender && newVideoTrack) {
                  videoSender.replaceTrack(newVideoTrack).catch((err) => {
                    console.error('Error replacing track:', err);
                  });
                }
              }
            });

            setIsScreenSharing(false);
            userStream.getTracks().forEach((track) => {
              if (track.kind === 'audio') {
                track.stop();
              }
            });
          } catch (err) {
            console.error('Error stopping screen share:', err);
            setIsScreenSharing(false);
          }
        };
      } catch (err) {
        console.error('Error sharing screen:', err);
        setError('Failed to share screen. Please try again.');
      }
    }
  };

  const copyRoomId = () => {
    navigator.clipboard.writeText(roomId).then(() => {
      setRoomIdCopied(true);
      setTimeout(() => setRoomIdCopied(false), 2000);
    });
  };

  const toggleFullscreen = async () => {
    if (!videoGridRef.current) return;

    try {
      if (!isFullscreen) {
        // Enter fullscreen
        if (videoGridRef.current.requestFullscreen) {
          await videoGridRef.current.requestFullscreen();
        } else if ((videoGridRef.current as any).webkitRequestFullscreen) {
          await (videoGridRef.current as any).webkitRequestFullscreen();
        } else if ((videoGridRef.current as any).mozRequestFullScreen) {
          await (videoGridRef.current as any).mozRequestFullScreen();
        } else if ((videoGridRef.current as any).msRequestFullscreen) {
          await (videoGridRef.current as any).msRequestFullscreen();
        }
      } else {
        // Exit fullscreen
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen();
        } else if ((document as any).mozCancelFullScreen) {
          await (document as any).mozCancelFullScreen();
        } else if ((document as any).msExitFullscreen) {
          await (document as any).msExitFullscreen();
        }
      }
    } catch (err) {
      console.error('Error toggling fullscreen:', err);
    }
  };

  // Listen for fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isCurrentlyFullscreen = !!(
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement
      );
      setIsFullscreen(isCurrentlyFullscreen);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
    };
  }, []);

  const leaveRoom = () => {
    if (myStream) {
      myStream.getTracks().forEach((track) => track.stop());
    }
    // Exit fullscreen if active
    if (isFullscreen) {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      } else if ((document as any).webkitExitFullscreen) {
        (document as any).webkitExitFullscreen();
      } else if ((document as any).mozCancelFullScreen) {
        (document as any).mozCancelFullScreen();
      } else if ((document as any).msExitFullscreen) {
        (document as any).msExitFullscreen();
      }
    }
    router.push('/');
  };

  const retryConnection = () => {
    setError(null);
    setIsLoading(true);
    setHasPermission(false);
    window.location.reload();
  };

  if (isLoading && !hasPermission) {
    return <LoadingScreen />;
  }

  if (error && !hasPermission) {
    return <ErrorDisplay error={error} onRetry={retryConnection} />;
  }

  return (
    <>
      <div className="min-h-screen bg-gray-900 text-white">
        <div className="container mx-auto p-3 sm:p-4 lg:p-6">
          <RoomHeader
            roomId={roomId}
            userName={userName}
            roomIdCopied={roomIdCopied}
            onCopyRoomId={copyRoomId}
            onLeaveRoom={leaveRoom}
          />

          <VideoGrid
            myStream={myStream}
            myUserName={userName}
            isVideoEnabled={isVideoEnabled}
            peers={peers}
            videoGridRef={videoGridRef}
          />

          <Controls
            isAudioEnabled={isAudioEnabled}
            isVideoEnabled={isVideoEnabled}
            isScreenSharing={isScreenSharing}
            isPushToTalk={isPushToTalk}
            isPushingToTalk={isPushingToTalk}
            isFullscreen={isFullscreen}
            isSpeakerEnabled={isSpeakerEnabled}
            isChatOpen={isChatOpen}
            isParticipantsOpen={isParticipantsOpen}
            onToggleAudio={toggleAudio}
            onToggleVideo={toggleVideo}
            onToggleScreenShare={toggleScreenShare}
            onTogglePushToTalk={togglePushToTalk}
            onPushToTalkStart={handlePushToTalkStart}
            onPushToTalkEnd={handlePushToTalkEnd}
            onToggleSpeaker={toggleSpeaker}
            onToggleFullscreen={toggleFullscreen}
            onToggleChat={() => {
              setIsChatOpen(!isChatOpen);
              setIsParticipantsOpen(false);
            }}
            onToggleParticipants={() => {
              setIsParticipantsOpen(!isParticipantsOpen);
              setIsChatOpen(false);
            }}
            onShowReactions={() => {
              window.dispatchEvent(new CustomEvent('show-reactions-picker'));
            }}
            onLeaveRoom={leaveRoom}
          />

          <Chat
            isOpen={isChatOpen}
            onClose={() => setIsChatOpen(false)}
            userName={userName}
            onSendMessage={sendChatMessage}
            messages={chatMessages}
          />

          <ParticipantsList
            isOpen={isParticipantsOpen}
            onClose={() => setIsParticipantsOpen(false)}
            participants={[
              { id: myUserId.current, name: userName, isAudioEnabled, isVideoEnabled },
              ...Array.from(peers.values()).map((peer) => ({
                id: peer.userId,
                name: peer.userName,
              })),
            ]}
            currentUserId={myUserId.current}
          />

          <Reactions onSendReaction={sendReaction} reactions={reactions} />
        </div>
      </div>
      {error && hasPermission && (
        <ErrorToast
          message={error}
          onClose={() => setError(null)}
          duration={8000}
        />
      )}
    </>
  );
}
