import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  PhoneOff, 
  Mic, 
  MicOff, 
  Video, 
  VideoOff, 
  Square, 
  RefreshCw, 
  AlertCircle,
  Monitor,
  MonitorOff,
  Share
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { CallData } from '@/store/callStore';
import { cn } from '@/lib/utils';

interface ActiveCallModalProps {
  isOpen: boolean;
  call: CallData | null;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isMuted: boolean;
  isVideoEnabled: boolean;
  isScreenSharing: boolean;
  callStatus: string;
  onEndCall: () => void;
  onToggleMute: () => void;
  onToggleVideo: () => void;
  onToggleScreenShare: () => void;
}

export function ActiveCallModal({
  isOpen,
  call,
  localStream,
  remoteStream,
  isMuted,
  isVideoEnabled,
  isScreenSharing,
  callStatus,
  onEndCall,
  onToggleMute,
  onToggleVideo,
  onToggleScreenShare,
}: ActiveCallModalProps) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  
  // State for video rendering issues
  const [localVideoError, setLocalVideoError] = useState(false);
  const [remoteVideoError, setRemoteVideoError] = useState(false);
  const [localVideoRendered, setLocalVideoRendered] = useState(false);
  const [remoteVideoRendered, setRemoteVideoRendered] = useState(false);
  const [showRefreshButton, setShowRefreshButton] = useState(false);
  const [forceRender, setForceRender] = useState(0);
  const [autoRefreshAttempted, setAutoRefreshAttempted] = useState(false);

  // Define variables at the top to avoid usage before initialization
  const isVideoCall = call?.type === 'video';
  const isConnected = callStatus === 'active';
  const hasRemoteVideo = remoteStream && remoteStream.getVideoTracks().length > 0;
  const hasLocalVideo = localStream && localStream.getVideoTracks().length > 0;
  const shouldShowVideoIssues = isVideoCall && isConnected && 
    ((hasLocalVideo && !localVideoRendered) || (hasRemoteVideo && !remoteVideoRendered));



  // Auto-refresh function
  const handleAutoRefresh = () => {
    console.log('[ActiveCallModal] Auto-refreshing video streams');
    setAutoRefreshAttempted(true);
    setForceRender(prev => prev + 1);
    
    setTimeout(() => {
      if (!localVideoRendered && !remoteVideoRendered) {
        setShowRefreshButton(true);
      }
    }, 2000);
  };

  // Auto-detect AND auto-refresh video rendering issues
  useEffect(() => {
    if (isVideoCall && hasLocalVideo && !localVideoRendered && !autoRefreshAttempted) {
      const timer = setTimeout(() => {
        console.log('[ActiveCallModal] Local video auto-detection timeout - attempting auto-refresh');
        setShowRefreshButton(true);
        
        // AUTO-REFRESH: Try to fix the video automatically
        if (!localVideoRendered && !autoRefreshAttempted) {
          console.log('[ActiveCallModal] Attempting automatic video refresh');
          handleAutoRefresh();
        }
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [isVideoCall, hasLocalVideo, localVideoRendered, remoteVideoRendered, autoRefreshAttempted]);

  // Reset detection when call changes
  useEffect(() => {
    if (isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLocalVideoRendered(false);
      setRemoteVideoRendered(false);
      setShowRefreshButton(false);
      setLocalVideoError(false);
      setRemoteVideoError(false);
      setAutoRefreshAttempted(false);
    }
  }, [isOpen, call?.id]);

  // Enhanced local video synchronization
  useEffect(() => {
    const localVideo = localVideoRef.current;
    if (localVideo && localStream) {
      console.log('[ActiveCallModal] Setting local video stream');
      
      // Clear previous stream
      localVideo.srcObject = null;
      
      setTimeout(() => {
        try {
          localVideo.srcObject = localStream;
          
          localVideo.onloadeddata = () => {
            console.log('[ActiveCallModal] Local video data loaded');
            setLocalVideoRendered(true);
            setLocalVideoError(false);
            setAutoRefreshAttempted(false);
          };
          
          localVideo.oncanplay = () => {
            console.log('[ActiveCallModal] Local video can play');
            setLocalVideoRendered(true);
            setLocalVideoError(false);
            setAutoRefreshAttempted(false);
          };
          
          localVideo.onerror = (e) => {
            console.error('[ActiveCallModal] Local video error:', e);
            setLocalVideoError(true);
            setShowRefreshButton(true);
          };
          
          // More aggressive play attempt
          const playAttempt = () => {
            localVideo.play().then(() => {
              console.log('[ActiveCallModal] Local video play successful');
              setLocalVideoRendered(true);
            }).catch(e => {
              console.warn('[ActiveCallModal] Local video autoplay failed, retrying:', e);
              setTimeout(() => {
                localVideo.play().catch(e2 => {
                  console.error('[ActiveCallModal] Local video retry failed:', e2);
                  setShowRefreshButton(true);
                });
              }, 500);
            });
          };
          
          playAttempt();
          
        } catch (error) {
          console.error('[ActiveCallModal] Error setting local video:', error);
          setLocalVideoError(true);
          setShowRefreshButton(true);
        }
      }, 100);
    }
  }, [localStream, forceRender]);

  // Enhanced remote video synchronization
  useEffect(() => {
    const remoteVideo = remoteVideoRef.current;
    if (remoteVideo && remoteStream) {
      console.log('[ActiveCallModal] Setting remote video stream');
      
      // Clear previous stream
      remoteVideo.srcObject = null;
      
      setTimeout(() => {
        try {
          remoteVideo.srcObject = remoteStream;
          
          remoteVideo.onloadeddata = () => {
            console.log('[ActiveCallModal] Remote video data loaded');
            setRemoteVideoRendered(true);
            setRemoteVideoError(false);
          };
          
          remoteVideo.oncanplay = () => {
            console.log('[ActiveCallModal] Remote video can play');
            setRemoteVideoRendered(true);
            setRemoteVideoError(false);
          };
          
          remoteVideo.onerror = (e) => {
            console.error('[ActiveCallModal] Remote video error:', e);
            setRemoteVideoError(true);
            setShowRefreshButton(true);
          };
          
          // More aggressive play attempt for remote video
          const playAttempt = () => {
            remoteVideo.play().then(() => {
              console.log('[ActiveCallModal] Remote video play successful');
              setRemoteVideoRendered(true);
            }).catch(e => {
              console.warn('[ActiveCallModal] Remote video autoplay failed, retrying:', e);
              setTimeout(() => {
                remoteVideo.play().catch(e2 => {
                  console.error('[ActiveCallModal] Remote video retry failed:', e2);
                  setShowRefreshButton(true);
                });
              }, 500);
            });
          };
          
          playAttempt();
          
        } catch (error) {
          console.error('[ActiveCallModal] Error setting remote video:', error);
          setRemoteVideoError(true);
          setShowRefreshButton(true);
        }
      }, 100);
    }
  }, [remoteStream, forceRender]);


  const forceVideoRender = () => {
    console.log('[ActiveCallModal] Manual video refresh requested');
    setForceRender(prev => prev + 1);
    setShowRefreshButton(false);
    setLocalVideoRendered(false);
    setRemoteVideoRendered(false);
    setAutoRefreshAttempted(false);
  };

  if (!call) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onEndCall()}>
      <DialogContent className="max-w-6xl w-full h-[90vh] bg-slate-900 border-0 p-0 overflow-hidden">
        <div className="flex flex-col h-full">
          {/* Video Issue Banner */}
          {shouldShowVideoIssues && (
            <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-50">
              <div className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl backdrop-blur-sm border transition-all duration-300 animate-pulse",
                showRefreshButton 
                  ? "bg-amber-500/20 border-amber-500/50 text-amber-200" 
                  : "bg-blue-500/20 border-blue-500/50 text-blue-200"
              )}>
                <AlertCircle className="h-5 w-5" />
                <div className="text-center">
                  <p className="font-medium">
                    {showRefreshButton 
                      ? autoRefreshAttempted 
                        ? "Still having video issues?" 
                        : "Video having trouble loading"
                      : "Setting up video..."}
                  </p>
                  <p className="text-sm opacity-80">
                    {showRefreshButton 
                      ? autoRefreshAttempted
                        ? "We tried to fix it automatically"
                        : "Try refreshing the video stream"
                      : "Please wait a moment"}
                  </p>
                </div>
                {showRefreshButton && (
                  <Button
                    onClick={forceVideoRender}
                    size="sm"
                    className={cn(
                      "text-white ml-2",
                      autoRefreshAttempted 
                        ? "bg-amber-600 hover:bg-amber-700" 
                        : "bg-amber-500 hover:bg-amber-600"
                    )}
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    {autoRefreshAttempted ? "Try Again" : "Fix Video"}
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Main Video Area */}
          <div className="flex-1 relative bg-slate-800 rounded-lg overflow-hidden">
            
            {/* REMOTE VIDEO - Full Screen */}
            {isVideoCall && hasRemoteVideo && !remoteVideoError ? (
              <div className="w-full h-full bg-black">
                <video
                  key={`remote-${forceRender}`}
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  muted={false}
                  className="w-full h-full object-cover"
                  style={{ 
                    display: 'block',
                    background: 'black',
                    transform: 'scaleX(-1)'
                  }}
                />
                {remoteVideoRendered && (
                  <div className="absolute top-4 left-4 bg-green-600/90 text-white px-3 py-1 rounded-lg text-sm backdrop-blur-sm">
                    {isScreenSharing ? (
                      <span className="flex items-center gap-2">
                        <Share className="h-4 w-4" />
                        {call.caller.name} is sharing screen
                      </span>
                    ) : (
                      `📹 ${call.caller.name}`
                    )}
                  </div>
                )}
              </div>
            ) : (
              // Fallback when no remote video
              <div className="flex flex-col items-center justify-center h-full space-y-6 bg-slate-900">
                <Avatar className="h-32 w-32 ring-4 ring-wa-green/30">
                  <AvatarImage src={call.caller.avatar} />
                  <AvatarFallback className="text-3xl bg-gradient-to-br from-wa-green to-emerald-600 text-white">
                    {call.caller.name?.[0]?.toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="text-center text-white space-y-2">
                  <h3 className="text-2xl font-bold">{call.caller.name}</h3>
                  <div className="flex items-center justify-center gap-2 text-lg">
                    <div className={cn(
                      "w-3 h-3 rounded-full animate-pulse",
                      isConnected ? "bg-green-500" : "bg-yellow-500"
                    )} />
                    <p className={cn(
                      "font-medium",
                      isConnected ? "text-green-400" : "text-yellow-400"
                    )}>
                      {isConnected ? 'Connected' : 'Connecting...'}
                    </p>
                  </div>
                  {autoRefreshAttempted && (
                    <p className="text-blue-400 text-sm">
                      🔄 Attempting to fix video...
                    </p>
                  )}
                  {remoteVideoError && (
                    <p className="text-amber-400 text-sm flex items-center gap-2">
                      <AlertCircle className="h-4 w-4" />
                      Video connection issue
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* LOCAL VIDEO PREVIEW - Picture-in-Picture */}
            {isVideoCall && hasLocalVideo && !localVideoError && (
              <div className={cn(
                "absolute bottom-4 right-4 bg-slate-900 rounded-xl overflow-hidden border-2 shadow-2xl transition-all duration-300",
                localVideoRendered 
                  ? "w-64 h-48 border-white/30" 
                  : "w-48 h-36 border-amber-500/50 animate-pulse",
                isScreenSharing && "border-green-500/60 ring-2 ring-green-500/30"
              )}>
                <video
                  key={`local-${forceRender}`}
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                  style={{ 
                    display: 'block',
                    background: 'black'
                  }}
                />
                <div className="absolute bottom-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded backdrop-blur-sm">
                  {isScreenSharing ? (
                    <span className="flex items-center gap-1">
                      <Share className="h-3 w-3" />
                      Sharing screen
                      {isMuted && ' • 🔇 Muted'}
                    </span>
                  ) : (
                    <span>
                      👤 You {isMuted && '• 🔇 Muted'}
                      {!localVideoRendered && autoRefreshAttempted && ' • Fixing...'}
                      {!localVideoRendered && !autoRefreshAttempted && ' • Connecting...'}
                    </span>
                  )}
                </div>
                {localVideoError && (
                  <div className="absolute inset-0 bg-red-500/20 flex items-center justify-center">
                    <span className="text-white text-sm">Camera issue</span>
                  </div>
                )}
              </div>
            )}

            {/* Screen Sharing Indicator */}
            {isScreenSharing && (
              <div className="absolute top-4 right-4 bg-green-600/90 text-white px-3 py-2 rounded-lg backdrop-blur-sm border border-green-400/50">
                <div className="flex items-center gap-2">
                  <Share className="h-4 w-4" />
                  <span className="font-medium">You are sharing your screen</span>
                </div>
              </div>
            )}

            {/* Connection Status */}
            <div className="absolute top-4 left-4 bg-black/70 text-white px-4 py-3 rounded-xl backdrop-blur-sm border border-white/20">
              <div className="flex items-center gap-3">
                <div className={cn(
                  "w-3 h-3 rounded-full animate-pulse",
                  isConnected ? "bg-green-500" : "bg-yellow-500"
                )} />
                <div>
                  <div className="font-semibold text-lg">{call.caller.name}</div>
                  <div className="text-sm opacity-90 flex items-center gap-2">
                    <span>
                      {isScreenSharing ? '🖥️ Screen Sharing' : isVideoCall ? '📹 Video' : '🎙️ Audio'}
                    </span>
                    <span>•</span>
                    <span className={cn(
                      isConnected ? "text-green-400" : "text-yellow-400"
                    )}>
                      {isConnected ? 'Connected' : callStatus}
                      {autoRefreshAttempted && ' • Fixing video...'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Video Status Indicators */}
            <div className="absolute bottom-4 left-4 bg-black/60 text-white px-3 py-2 rounded-lg text-xs space-y-1 backdrop-blur-sm">
              <div className="flex items-center gap-2">
                <div className={cn(
                  "w-2 h-2 rounded-full animate-pulse",
                  localVideoRendered ? "bg-green-500" : 
                  autoRefreshAttempted ? "bg-blue-500" : "bg-amber-500"
                )} />
                <span>
                  {isScreenSharing ? 'Screen share' : 'Your camera'}: {
                    localVideoRendered ? 'Ready' : 
                    autoRefreshAttempted ? 'Fixing...' : 'Loading...'
                  }
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className={cn(
                  "w-2 h-2 rounded-full animate-pulse",
                  remoteVideoRendered ? "bg-green-500" : 
                  autoRefreshAttempted ? "bg-blue-500" : "bg-amber-500"
                )} />
                <span>
                  Their camera: {
                    remoteVideoRendered ? 'Ready' : 
                    autoRefreshAttempted ? 'Fixing...' : 'Loading...'
                  }
                </span>
              </div>
            </div>
          </div>

          {/* Call Controls */}
          <div className="p-6 bg-slate-800/80 backdrop-blur-sm border-t border-slate-600">
            <div className="flex justify-center gap-4">
              {/* Mute/Unmute */}
              <Button
                onClick={onToggleMute}
                size="lg"
                className={cn(
                  "h-14 w-14 rounded-full transition-all duration-200",
                  isMuted 
                    ? "bg-red-500 hover:bg-red-600 shadow-lg scale-105" 
                    : "bg-slate-600/80 hover:bg-slate-700 shadow-md hover:scale-105"
                )}
              >
                {isMuted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
              </Button>

              {/* Video Toggle */}
              {isVideoCall && (
                <Button
                  onClick={onToggleVideo}
                  size="lg"
                  className={cn(
                    "h-14 w-14 rounded-full transition-all duration-200",
                    !isVideoEnabled 
                      ? "bg-red-500 hover:bg-red-600 shadow-lg scale-105" 
                      : "bg-slate-600/80 hover:bg-slate-700 shadow-md hover:scale-105"
                  )}
                >
                  {isVideoEnabled ? <Video className="h-6 w-6" /> : <VideoOff className="h-6 w-6" />}
                </Button>
              )}

              {/* Screen Share Toggle */}
              {isVideoCall && (
                <Button
                  onClick={onToggleScreenShare}
                  size="lg"
                  className={cn(
                    "h-14 w-14 rounded-full transition-all duration-200",
                    isScreenSharing
                      ? "bg-green-500 hover:bg-green-600 shadow-lg scale-105" 
                      : "bg-slate-600/80 hover:bg-slate-700 shadow-md hover:scale-105"
                  )}
                >
                  {isScreenSharing ? (
                    <MonitorOff className="h-6 w-6" />
                  ) : (
                    <Monitor className="h-6 w-6" />
                  )}
                </Button>
              )}

              {/* End Call */}
              <Button
                onClick={onEndCall}
                size="lg"
                className="h-14 w-14 rounded-full bg-red-500 hover:bg-red-600 shadow-lg transition-all duration-200 hover:scale-105"
              >
                <PhoneOff className="h-6 w-6" />
              </Button>
            </div>

            {/* Status Info */}
            <div className="text-center mt-4">
              <p className={cn(
                "text-sm font-medium transition-colors duration-300",
                isConnected ? "text-green-400" : "text-yellow-400"
              )}>
                {isConnected ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    Connected • {
                      isScreenSharing ? 'Screen sharing active' :
                      localVideoRendered && remoteVideoRendered ? 'Video active' :
                      autoRefreshAttempted ? 'Fixing video...' :
                      localVideoRendered ? 'Your video ready' :
                      remoteVideoRendered ? 'Their video ready' :
                      'Setting up video...'
                    }
                  </span>
                ) : (
                  `Status: ${callStatus}`
                )}
              </p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}