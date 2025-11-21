/* eslint-disable @typescript-eslint/no-explicit-any */
// src/store/callStore.ts
import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { wsManager } from "@/service/websocket";

export interface CallUser {
  id: string;
  name: string;
  avatar?: string;
}

export interface CallData {
  id: string;
  caller: CallUser;
  recipient: CallUser;
  type: "audio" | "video";
  status: "ringing" | "accepted" | "rejected" | "ended" | "connecting";
  startTime?: Date;
  endTime?: Date;
  duration?: number;
}

export interface CallState {
  // WebRTC
  peerConnection: RTCPeerConnection | null;
  dataChannel: RTCDataChannel | null;

  // Current call
  activeCall: CallData | null;
  pendingOffer: { callId: string; sdp: any } | null;

  // Media streams
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;

  // Call status
  callStatus: "idle" | "ringing" | "connecting" | "active" | "ended" | "failed";
  connectionStatus: "connected" | "disconnected" | "connecting";

  // Call controls
  isMuted: boolean;
  isVideoEnabled: boolean;
  isScreenSharing: boolean;
  isLocalVideoEnabled: boolean;

  // Screen sharing state


  // UI state
  isCallInProgress: boolean;
  isIncomingCall: boolean;
  error: string | null;
  loading: boolean;
}

export interface CallActions {
  // WebRTC management
  initializePeerConnection: () => void;
  destroyPeerConnection: () => void;

  // Call management
  initiateCall: (recipientId: string, type: "audio" | "video") => Promise<void>;
  acceptCall: () => Promise<void>;
  rejectCall: () => void;
  endCall: () => void;

  // Media controls
  toggleMute: () => void;
  toggleVideo: () => void;
  toggleScreenShare: () => Promise<void>;
  checkVideoTracks: () => void;
  refreshVideoElements: () => void;

  // Stream management
  setupLocalStream: (withVideo: boolean) => Promise<void>;
  cleanupStreams: () => void;

  // Signaling
  handleOffer: (offer: RTCSessionDescriptionInit, callId: string) => Promise<void>;
  handleAnswer: (answer: RTCSessionDescriptionInit) => Promise<void>;
  handleIceCandidate: (candidate: RTCIceCandidateInit) => void;
  processPendingOffer: () => Promise<void>;

  // Screen sharing
  startScreenShare: () => Promise<void>;
  stopScreenShare: () => Promise<void>;

  // Error handling
  setError: (error: string | null) => void;
  clearError: () => void;
  updateCallStatus: (status: CallData["status"]) => void;
}

export type CallStore = CallState & CallActions;

// WebRTC configuration
const rtcConfig: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

export const useCallStore = create<CallStore>()(
  devtools(
    (set, get) => ({
      // Initial state
      peerConnection: null,
      dataChannel: null,
      activeCall: null,
      pendingOffer: null,
      localStream: null,
      remoteStream: null,
      callStatus: "idle",
      connectionStatus: "disconnected",
      isMuted: false,
      isVideoEnabled: true,
      isScreenSharing: false,
      isLocalVideoEnabled: true,
      isCallInProgress: false,
      isIncomingCall: false,
      error: null,
      loading: false,

      /**
       * Initialize WebRTC Peer Connection
       */
      initializePeerConnection: () => {
        try {
          const peerConnection = new RTCPeerConnection(rtcConfig);
          
          // Handle incoming remote stream - THIS IS CRITICAL
          peerConnection.ontrack = (event) => {
            console.log("[CallStore] Received remote track:", event.streams[0]);
            if (event.streams && event.streams[0]) {
              set({ 
                remoteStream: event.streams[0],
                callStatus: "active"
              });
            }
          };

          // Handle ICE candidates
          peerConnection.onicecandidate = (event) => {
            if (event.candidate) {
              const { activeCall } = get();
              if (activeCall) {
                console.log("[CallStore] Sending ICE candidate", event.candidate);
                wsManager.sendIceCandidate(activeCall.id, event.candidate);
              }
            }
          };

          // Handle connection state changes
          peerConnection.onconnectionstatechange = () => {
            const state = peerConnection.connectionState;
            console.log("[CallStore] Connection state:", state);
            
            if (state === "connected") {
              set({ 
                connectionStatus: "connected",
                callStatus: "active"
              });
            } else if (state === "disconnected" || state === "failed") {
              set({ 
                callStatus: "failed",
                connectionStatus: "disconnected" 
              });
            } else if (state === "connecting") {
              set({ callStatus: "connecting" });
            }
          };

          // Add local stream if available
          const { localStream } = get();
          if (localStream) {
            localStream.getTracks().forEach(track => {
              peerConnection.addTrack(track, localStream);
            });
          }

          set({ peerConnection });

          // Process any pending offer
          setTimeout(() => {
            get().processPendingOffer();
          }, 100);

        } catch (error: any) {
          console.error('[CallStore] Failed to initialize peer connection:', error);
          set({ error: `WebRTC initialization failed: ${error.message}` });
        }
      },

      /**
       * Process pending offer
       */
      processPendingOffer: async () => {
        const { pendingOffer, activeCall, peerConnection } = get();
        if (!pendingOffer || !activeCall || !peerConnection) return;

        console.log("[CallStore] Processing pending offer");
        try {
          await get().handleOffer(pendingOffer.sdp, pendingOffer.callId);
          set({ pendingOffer: null });
        } catch (error) {
          console.error("[CallStore] Failed to process pending offer:", error);
        }
      },

      /**
       * Initiate a new call
       */
      initiateCall: async (recipientId: string, type: "audio" | "video") => {
        try {
          set({ loading: true, error: null });

          // Setup local media stream
          await get().setupLocalStream(type === "video");
          
          // Initialize peer connection
          get().initializePeerConnection();

          const callId = `call-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
          
          // Create call data
          const callData: CallData = {
            id: callId,
            caller: { id: "current-user", name: "You" },
            recipient: { id: recipientId, name: "Recipient" },
            type,
            status: "ringing",
          };

          set({
            activeCall: callData,
            callStatus: "ringing",
            isCallInProgress: true,
            loading: false,
          });

          // Notify via WebSocket
          wsManager.initiateCall(recipientId, type, callId);

          // Create and send offer
          setTimeout(async () => {
            try {
              const { peerConnection } = get();
              if (!peerConnection) {
                console.error("[CallStore] No peer connection when creating offer");
                return;
              }

              console.log("[CallStore] Creating offer");
              const offer = await peerConnection.createOffer();
              
              await peerConnection.setLocalDescription(offer);
              console.log("[CallStore] Local description set");
              
              // Send offer to recipient
              wsManager.sendSDP(callId, offer);

            } catch (error: any) {
              console.error("[CallStore] Failed to create offer:", error);
              set({ error: `Failed to start call: ${error.message}` });
            }
          }, 500);

        } catch (error: any) {
          console.error("[CallStore] Failed to initiate call:", error);
          set({ 
            error: `Failed to start call: ${error.message}`,
            loading: false,
            callStatus: "failed"
          });
          get().cleanupStreams();
        }
      },

      /**
       * Accept incoming call
       */
      acceptCall: async () => {
        try {
          const { activeCall } = get();
          if (!activeCall) {
            throw new Error("No incoming call to accept");
          }

          set({ loading: true, error: null });

          // Setup local media stream based on call type
          await get().setupLocalStream(activeCall.type === "video");
          
          // Initialize peer connection
          get().initializePeerConnection();

          set({ 
            callStatus: "connecting",
            isIncomingCall: false,
            isCallInProgress: true,
            loading: false 
          });

          // Notify via WebSocket
          wsManager.acceptCall(activeCall.id);

          console.log("[CallStore] Call accepted, waiting for offer...");

        } catch (error: any) {
          console.error("[CallStore] Failed to accept call:", error);
          set({ 
            error: `Failed to accept call: ${error.message}`,
            loading: false,
            callStatus: "failed"
          });
          get().cleanupStreams();
        }
      },

      /**
       * Handle incoming offer
       */
      handleOffer: async (offer: RTCSessionDescriptionInit, callId: string) => {
        try {
          const { peerConnection, activeCall } = get();
          if (!peerConnection || !activeCall) {
            console.log("[CallStore] Storing offer for later");
            set({ pendingOffer: { callId, sdp: offer } });
            return;
          }

          console.log("[CallStore] Handling offer from caller");
          
          // Set the remote description first
          await peerConnection.setRemoteDescription(offer);
          
          // Create and send answer
          const answer = await peerConnection.createAnswer();
          await peerConnection.setLocalDescription(answer);
          
          // Send the answer back to the caller
          wsManager.sendSDP(callId, answer);

          set({ callStatus: "connecting" });

        } catch (error: any) {
          console.error("[CallStore] Failed to handle offer:", error);
          set({ error: `Call setup failed: ${error.message}` });
        }
      },

      /**
       * Handle incoming answer
       */
      handleAnswer: async (answer: RTCSessionDescriptionInit) => {
        try {
          const { peerConnection } = get();
          if (!peerConnection) {
            console.error("[CallStore] No peer connection when handling answer");
            return;
          }

          console.log("[CallStore] Handling answer from callee");
          
          // Set the remote description with the answer
          await peerConnection.setRemoteDescription(answer);
          console.log("[CallStore] Answer set as remote description");

          set({ callStatus: "active" });

        } catch (error: any) {
          console.error("[CallStore] Failed to handle answer:", error);
          set({ error: `Call setup failed: ${error.message}` });
        }
      },

      /**
       * Handle incoming ICE candidate
       */
      handleIceCandidate: async (candidate: RTCIceCandidateInit) => {
        try {
          const { peerConnection } = get();
          if (!peerConnection) return;

          console.log("[CallStore] Handling ICE candidate");
          await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (error: any) {
          console.error("[CallStore] Failed to handle ICE candidate:", error);
        }
      },

      /**
       * Reject incoming call
       */
      rejectCall: () => {
        const { activeCall } = get();

        if (activeCall) {
          wsManager.rejectCall(activeCall.id);
          get().updateCallStatus("rejected");
        }

        set({
          activeCall: null,
          callStatus: "ended",
          isIncomingCall: false,
          isCallInProgress: false,
        });

        get().cleanupStreams();
      },

      /**
       * End current call
       */
      endCall: () => {
        const { activeCall } = get();

        if (activeCall) {
          wsManager.endCall(activeCall.id);
          get().updateCallStatus("ended");
        }

        set({
          activeCall: null,
          callStatus: "ended",
          isCallInProgress: false,
          isIncomingCall: false,
          isScreenSharing: false,
        });

        setTimeout(() => {
          get().cleanupStreams();
          get().destroyPeerConnection();
          set({ callStatus: "idle" });
        }, 1000);
      },

      /**
       * Setup local media stream
       */
      setupLocalStream: async (withVideo: boolean) => {
        try {
          const constraints: MediaStreamConstraints = {
            audio: true,
            video: withVideo ? {
              width: { ideal: 1280 },
              height: { ideal: 720 },
              frameRate: { ideal: 30 },
            } : false,
          };

          const stream = await navigator.mediaDevices.getUserMedia(constraints);

          // Add stream to peer connection if it exists
          const { peerConnection } = get();
          if (peerConnection) {
            stream.getTracks().forEach((track) => {
              peerConnection.addTrack(track, stream);
            });
          }

          set({
            localStream: stream,
            isVideoEnabled: withVideo,
            isLocalVideoEnabled: withVideo,
          });
        } catch (error: any) {
          console.error("[CallStore] Failed to get media stream:", error);
          throw new Error(`Media access denied: ${error.message}`);
        }
      },
      refreshVideoElements: () => {
  console.log('[CallStore] Refreshing video elements state');
  const { localStream, remoteStream } = get();
  
  // This will trigger the useEffect hooks in the modal
  set({ 
    localStream: localStream ? new MediaStream(localStream.getTracks()) : null,
    remoteStream: remoteStream ? new MediaStream(remoteStream.getTracks()) : null
  });
  
  // Restore original streams after a brief moment
  setTimeout(() => {
    set({ localStream, remoteStream });
  }, 100);
},
        checkVideoTracks: () => {
        const { localStream, remoteStream, peerConnection } = get();
        
        console.log('=== VIDEO TRACKS DEBUG ===');
        console.log('Local stream:', localStream);
        console.log('Remote stream:', remoteStream);
        
        if (localStream) {
          const videoTracks = localStream.getVideoTracks();
          console.log('Local video tracks:', videoTracks.length);
          videoTracks.forEach((track, i) => {
            console.log(`Local track ${i}:`, {
              enabled: track.enabled,
              readyState: track.readyState,
              kind: track.kind,
              label: track.label
            });
          });
        }
        
        if (remoteStream) {
          const videoTracks = remoteStream.getVideoTracks();
          console.log('Remote video tracks:', videoTracks.length);
          videoTracks.forEach((track, i) => {
            console.log(`Remote track ${i}:`, {
              enabled: track.enabled,
              readyState: track.readyState,
              kind: track.kind,
              label: track.label
            });
          });
        }
        
        if (peerConnection) {
          console.log('Peer connection state:', {
            signalingState: peerConnection.signalingState,
            connectionState: peerConnection.connectionState,
            iceConnectionState: peerConnection.iceConnectionState
          });
        }
        console.log('=== END DEBUG ===');
      },

      /**
       * Toggle audio mute
       */
      toggleMute: () => {
        const { localStream, isMuted } = get();

        if (localStream) {
          localStream.getAudioTracks().forEach((track) => {
            track.enabled = isMuted;
          });
        }

        set({ isMuted: !isMuted });
      },

      /**
       * Toggle video
       */
      toggleVideo: () => {
        const { localStream, isVideoEnabled } = get();

        if (localStream) {
          localStream.getVideoTracks().forEach((track) => {
            track.enabled = !isVideoEnabled;
          });
        }

        set({
          isVideoEnabled: !isVideoEnabled,
          isLocalVideoEnabled: !isVideoEnabled,
        });
      },

      /**
       * Toggle screen sharing
       */

      toggleScreenShare: async () => {
  try {
    const { isScreenSharing } = get();
    
    console.log('[CallStore] Toggling screen share, current state:', isScreenSharing);

    if (isScreenSharing) {
      // Stop screen sharing and revert to camera
      console.log('[CallStore] Stopping screen share');
      await get().stopScreenShare();
    } else {
      // Start screen sharing
      console.log('[CallStore] Starting screen share');
      await get().startScreenShare();
    }

  } catch (error: any) {
    console.error('[CallStore] Screen share failed:', error);
    set({ error: `Screen share failed: ${error.message}` });
  }
},


/**
 * Start screen sharing
 */
startScreenShare: async () => {
  try {
    const { peerConnection, localStream } = get();
    
    console.log('[CallStore] Requesting screen share');
    
    // Get screen stream
    const screenStream = await navigator.mediaDevices.getDisplayMedia({
      video: {
        cursor: 'always',
        displaySurface: 'window' // or 'browser', 'monitor'
      } as any,
      audio: true, // Include system audio if possible
    });

    console.log('[CallStore] Screen share obtained, tracks:', screenStream.getVideoTracks().length);

    // Replace video track in peer connection
    if (peerConnection && localStream) {
      const screenVideoTrack = screenStream.getVideoTracks()[0];
      const senders = peerConnection.getSenders();
      const videoSender = senders.find(sender => 
        sender.track?.kind === 'video'
      );
      
      if (videoSender && screenVideoTrack) {
        console.log('[CallStore] Replacing video track with screen share');
        await videoSender.replaceTrack(screenVideoTrack);
        
        // Keep the original audio from the camera
        const audioTracks = localStream.getAudioTracks();
        if (audioTracks.length > 0) {
          // Add audio track if not already present
          const hasAudioSender = senders.some(sender => 
            sender.track?.kind === 'audio'
          );
          if (!hasAudioSender) {
            peerConnection.addTrack(audioTracks[0], localStream);
          }
        }
      } else {
        console.warn('[CallStore] No video sender found for screen share');
      }
    }

    // Handle when user stops screen share via browser UI
    screenStream.getVideoTracks()[0].onended = () => {
      console.log('[CallStore] Screen share ended by user');
      get().stopScreenShare();
    };

    // Handle screen share errors
    screenStream.getVideoTracks()[0].onerror = (error) => {
      console.error('[CallStore] Screen share track error:', error);
      get().stopScreenShare();
    };

    set({
      localStream: screenStream,
      isScreenSharing: true,
      isVideoEnabled: true, // Ensure video is enabled
    });

    console.log('[CallStore] Screen share started successfully');

  } catch (error: any) {
    console.error('[CallStore] Failed to start screen share:', error);
    
    // If user cancels the screen share dialog, don't show an error
    if (error.name !== 'NotAllowedError' && error.name !== 'AbortError') {
      set({ error: `Screen share failed: ${error.message}` });
    }
    
    throw error;
  }
},

/**
 * Stop screen sharing and revert to camera
 */
stopScreenShare: async () => {
  try {
    const { peerConnection } = get();
    
    console.log('[CallStore] Stopping screen share, reverting to camera');
    
    // Get camera stream
    const cameraStream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        frameRate: { ideal: 30 },
      },
      audio: true,
    });

    // Replace screen track with camera track
    if (peerConnection) {
      const cameraVideoTrack = cameraStream.getVideoTracks()[0];
      const senders = peerConnection.getSenders();
      const videoSender = senders.find(sender => 
        sender.track?.kind === 'video'
      );
      
      if (videoSender && cameraVideoTrack) {
        console.log('[CallStore] Replacing screen track with camera track');
        await videoSender.replaceTrack(cameraVideoTrack);
      }
    }

    set({
      localStream: cameraStream,
      isScreenSharing: false,
      isVideoEnabled: true,
    });

    console.log('[CallStore] Successfully reverted to camera');

  } catch (error: any) {
    console.error('[CallStore] Failed to stop screen share:', error);
    set({ error: `Failed to revert to camera: ${error.message}` });
    
    // Even if reverting fails, mark screen sharing as stopped
    set({ isScreenSharing: false });
  }
},




    //   toggleScreenShare: async () => {
    //     const { isScreenSharing, localStream, peerConnection } = get();

    //     try {
    //       if (isScreenSharing) {
    //         await get().setupLocalStream(true);
    //       } else {
    //         const screenStream = await navigator.mediaDevices.getDisplayMedia({
    //           video: true,
    //           audio: true,
    //         });

    //         if (peerConnection && localStream) {
    //           const videoTrack = screenStream.getVideoTracks()[0];
    //           const senders = peerConnection.getSenders();
    //           const videoSender = senders.find(
    //             (sender) => sender.track?.kind === "video"
    //           );

    //           if (videoSender && videoTrack) {
    //             await videoSender.replaceTrack(videoTrack);
    //           }
    //         }

    //         set({
    //           localStream: screenStream,
    //           isScreenSharing: true,
    //         });

    //         screenStream.getVideoTracks()[0].onended = () => {
    //           get().toggleScreenShare();
    //         };
    //       }
    //     } catch (error: any) {
    //       console.error("[CallStore] Screen share failed:", error);
    //       set({ error: `Screen share failed: ${error.message}` });
    //     }
    //   },

      /**
       * Update call status
       */
      updateCallStatus: (status: CallData["status"]) => {
        const { activeCall } = get();
        if (activeCall) {
          set({
            activeCall: {
              ...activeCall,
              status,
              ...(status === "ended" && { endTime: new Date() }),
              ...(status === "accepted" && { startTime: new Date() }),
            },
          });
        }
      },

      /**
       * Cleanup media streams
       */
      cleanupStreams: () => {
        const { localStream, remoteStream } = get();

        if (localStream) {
          localStream.getTracks().forEach((track) => track.stop());
        }

        if (remoteStream) {
          remoteStream.getTracks().forEach((track) => track.stop());
        }

        set({
          localStream: null,
          remoteStream: null,
          isMuted: false,
          isVideoEnabled: true,
          isLocalVideoEnabled: true,
          isScreenSharing: false,
        });
      },

    

      /**
       * Destroy peer connection
       */
      destroyPeerConnection: () => {
        const { peerConnection, dataChannel } = get();

        if (peerConnection) {
          peerConnection.close();
        }

        if (dataChannel) {
          dataChannel.close();
        }

        set({
          peerConnection: null,
          dataChannel: null,
        });
      },

      /**
       * Set error
       */
      setError: (error: string | null) => {
        set({ error });
      },

      /**
       * Clear error
       */
      clearError: () => {
        set({ error: null });
      },
    }),
    {
      name: "call-store",
    }
  )
);

// WebSocket event handlers setup
export const setupCallWebSocketListeners = () => {
  // Incoming call
  wsManager.on("call:incoming", (call: CallData) => {
    console.log("[CallStore] Incoming call:", call);
    useCallStore.setState({
      activeCall: call,
      callStatus: "ringing",
      isIncomingCall: true,
    });
  });

  // Call accepted
  wsManager.on("call:accepted", (call: CallData) => {
    console.log("[CallStore] Call accepted:", call);
    useCallStore.setState({
      activeCall: call,
      callStatus: "connecting",
      isCallInProgress: true,
    });
  });

  // Call rejected
  wsManager.on("call:rejected", (call: CallData) => {
    console.log("[CallStore] Call rejected:", call);
    useCallStore.getState().updateCallStatus("rejected");
    setTimeout(() => useCallStore.getState().endCall(), 2000);
  });

  // Call ended
  wsManager.on("call:ended", (call: CallData) => {
    console.log("[CallStore] Call ended:", call);
    useCallStore.getState().endCall();
  });

  // WebRTC signaling events - FIXED VERSION
  wsManager.on("call:sdp", async (data: { callId: string; sdp: any }) => {
    const { activeCall } = useCallStore.getState();
    
    console.log("[CallStore] Received SDP:", data.sdp.type, "for call:", data.callId);
    
    if (!activeCall || activeCall.id !== data.callId) {
      console.log("[CallStore] Storing SDP for different call");
      return;
    }

    try {
      if (data.sdp.type === "offer") {
        console.log("[CallStore] Processing offer");
        await useCallStore.getState().handleOffer(data.sdp, data.callId);
      } else if (data.sdp.type === "answer") {
        console.log("[CallStore] Processing answer");
        await useCallStore.getState().handleAnswer(data.sdp);
      }
    } catch (error: any) {
      console.error("[CallStore] Failed to process SDP:", error);
      useCallStore.getState().setError(`Call signaling failed: ${error.message}`);
    }
  });

  wsManager.on("call:ice-candidate", (data: { callId: string; candidate: any }) => {
    console.log("[CallStore] Received ICE candidate", data);
    const { activeCall } = useCallStore.getState();
    if (!activeCall || activeCall.id !== data.callId) return;

    useCallStore.getState().handleIceCandidate(data.candidate);
  });
};

// Initialize WebSocket listeners
setupCallWebSocketListeners();