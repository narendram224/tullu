import { useState, useRef, useEffect } from 'react';
import { useCall } from '@/context/CallContext';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Phone,
  Video,
  Mic,
  MicOff,
  VideoOff,
  Maximize2,
  Minimize2,
  User,
  Monitor,
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

export function VideoCallOverlay() {
  const {
    activeCall,
    endCall,
    localStream,
    remoteStream,
    isMuted,
    isVideoEnabled,
    toggleMute,
    toggleVideo,
  } = useCall();
  const [isMinimized, setIsMinimized] = useState(false);
  const [screenShare, setScreenShare] = useState(false);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  // Update video streams
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  });

  if (!activeCall) return null;

  const participant = activeCall.caller.id === 'current-user' ? activeCall.recipient : activeCall.caller;

  return (
    <div className="fixed inset-0 z-50 bg-black">
      {/* Remote Video (Main) */}
      <div className="relative h-full">
        {remoteStream ? (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gray-900 flex items-center justify-center">
            <div className="text-center">
              <Avatar className="h-32 w-32 mx-auto mb-4">
                <AvatarImage src={participant.avatar} />
                <AvatarFallback>
                  <User className="h-16 w-16" />
                </AvatarFallback>
              </Avatar>
              <h2 className="text-2xl font-semibold text-white mb-2">{participant.name}</h2>
              <p className="text-gray-400">Connecting...</p>
            </div>
          </div>
        )}

        {/* Local Video (Picture-in-Picture) */}
        <div className="absolute top-4 right-4 w-32 h-48 bg-gray-800 rounded-lg overflow-hidden border-2 border-white/20">
          {localStream ? (
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <User className="h-8 w-8 text-gray-400" />
            </div>
          )}
          {!isVideoEnabled && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <VideoOff className="h-6 w-6 text-white" />
            </div>
          )}
        </div>

        {/* Call Info Overlay */}
        <div className="absolute top-0 left-0 right-0 p-4 bg-linear-to-b from-black/50 to-transparent">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                className="text-white hover:bg-white/20"
                onClick={() => setIsMinimized(!isMinimized)}
              >
                {isMinimized ? (
                  <Maximize2 className="h-5 w-5" />
                ) : (
                  <Minimize2 className="h-5 w-5" />
                )}
              </Button>
              <div>
                <p className="text-white font-medium">{participant.name}</p>
                <p className="text-white/70 text-sm">
                  {format(new Date(), 'hh:mm a')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-white text-sm">{activeCall.type === 'video' ? 'Video' : 'Voice'} Call</span>
            </div>
          </div>
        </div>

        {/* Call Controls */}
        <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/50 to-transparent">
          <div className="flex justify-center items-center gap-4">
            {/* Mute/Unmute */}
            <Button
              size="lg"
              className={cn(
                "rounded-full w-12 h-12",
                isMuted ? "bg-red-500 hover:bg-red-600" : "bg-white/20 hover:bg-white/30"
              )}
              onClick={toggleMute}
            >
              {isMuted ? <MicOff className="h-5 w-5 text-white" /> : <Mic className="h-5 w-5 text-white" />}
            </Button>

            {/* Video On/Off */}
            {activeCall.type === 'video' && (
              <Button
                size="lg"
                className={cn(
                  "rounded-full w-12 h-12",
                  !isVideoEnabled ? "bg-red-500 hover:bg-red-600" : "bg-white/20 hover:bg-white/30"
                )}
                onClick={toggleVideo}
              >
                {isVideoEnabled ? <Video className="h-5 w-5 text-white" /> : <VideoOff className="h-5 w-5 text-white" />}
              </Button>
            )}

            {/* Screen Share */}
            {activeCall.type === 'video' && (
              <Button
                size="lg"
                className={cn(
                  "rounded-full w-12 h-12",
                  screenShare ? "bg-blue-500 hover:bg-blue-600" : "bg-white/20 hover:bg-white/30"
                )}
                onClick={() => setScreenShare(!screenShare)}
              >
                <Monitor className="h-5 w-5 text-white" />
              </Button>
            )}

            {/* End Call */}
            <Button
              size="lg"
              className="rounded-full w-12 h-12 bg-red-500 hover:bg-red-600"
              onClick={endCall}
            >
              <Phone className="h-5 w-5 text-white rotate-[135deg]" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}