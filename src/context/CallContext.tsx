/* eslint-disable react-refresh/only-export-components */
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/purity */
import { createContext, useContext, useReducer, useRef, useEffect } from 'react';
import type { ReactNode } from 'react';
import { wsManager } from '@/service/websocket';
import type { CallData } from '@/service/websocket';

interface CallState {
  activeCall: CallData | null;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  callStatus: 'idle' | 'ringing' | 'accepted' | 'rejected' | 'ended';
  isMuted: boolean;
  isVideoEnabled: boolean;
  error: string | null;
}

type CallAction =
  | { type: 'CALL_START'; payload: CallData }
  | { type: 'CALL_ACCEPT' }
  | { type: 'CALL_REJECT' }
  | { type: 'CALL_END' }
  | { type: 'SET_STREAMS'; payload: { local?: MediaStream; remote?: MediaStream } }
  | { type: 'TOGGLE_MUTE' }
  | { type: 'TOGGLE_VIDEO' }
  | { type: 'SET_ERROR'; payload: string }
  | { type: 'CLEAR_ERROR' };

const initialState: CallState = {
  activeCall: null,
  localStream: null,
  remoteStream: null,
  callStatus: 'idle',
  isMuted: false,
  isVideoEnabled: true,
  error: null,
};

const callReducer = (state: CallState, action: CallAction): CallState => {
  switch (action.type) {
    case 'CALL_START':
      return {
        ...state,
        activeCall: action.payload,
        callStatus: 'ringing',
        error: null,
      };
    case 'CALL_ACCEPT':
      return { ...state, callStatus: 'accepted' };
    case 'CALL_REJECT':
      return { ...state, callStatus: 'rejected' };
    case 'CALL_END':
      return {
        ...state,
        activeCall: null,
        callStatus: 'ended',
        localStream: null,
        remoteStream: null,
        isMuted: false,
        isVideoEnabled: true,
      };
    case 'SET_STREAMS':
      return {
        ...state,
        localStream: action.payload.local || state.localStream,
        remoteStream: action.payload.remote || state.remoteStream,
      };
    case 'TOGGLE_MUTE':
      return { ...state, isMuted: !state.isMuted };
    case 'TOGGLE_VIDEO':
      return { ...state, isVideoEnabled: !state.isVideoEnabled };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    case 'CLEAR_ERROR':
      return { ...state, error: null };
    default:
      return state;
  }
};

interface CallContextType extends CallState {
  initiateCall: (recipientId: string, type: 'audio' | 'video') => Promise<void>;
  acceptCall: () => void;
  rejectCall: () => void;
  endCall: () => void;
  toggleMute: () => void;
  toggleVideo: () => void;
  clearError: () => void;
}

const CallContext = createContext<CallContextType | undefined>(undefined);

export const CallProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(callReducer, initialState);
  const peerConnection = useRef<RTCPeerConnection | null>(null);

 const setupPeerConnection = async () => {
    const configuration = {
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    };
    
    peerConnection.current = new RTCPeerConnection(configuration);

    peerConnection.current.ontrack = (event) => {
      dispatch({ type: 'SET_STREAMS', payload: { remote: event.streams[0] } });
    };

    peerConnection.current.onicecandidate = (event) => {
      if (event.candidate && state.activeCall) {
        wsManager.sendIceCandidate(state.activeCall.id, event.candidate);
      }
    };

    if (state.localStream) {
      state.localStream.getTracks().forEach(track => {
        peerConnection.current?.addTrack(track, state.localStream!);
      });
    }
  };
  const acceptCall = () => {
    if (state.activeCall) {
      wsManager.acceptCall(state.activeCall.id);
      dispatch({ type: 'CALL_ACCEPT' });
      setupPeerConnection();
    }
  };

  const setupWebSocketListeners = () => {
    wsManager.on('incomingCall', (call: CallData) => {
      dispatch({ type: 'CALL_START', payload: call });
      // Show incoming call notification
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(`Incoming ${call.type} call`, {
          body: `From ${call.caller.name}`,
        });
      }
    });

  

    wsManager.on('callStatus', (call: CallData) => {
      if (call.status === 'accepted') {
        dispatch({ type: 'CALL_ACCEPT' });
        setupPeerConnection();
      } else if (call.status === 'rejected') {
        dispatch({ type: 'CALL_REJECT' });
        setTimeout(() => dispatch({ type: 'CALL_END' }), 2000);
      } else if (call.status === 'ended') {
        dispatch({ type: 'CALL_END' });
        cleanupCall();
      }
    });
  };

  const cleanupCall = () => {
    if (state.localStream) {
      state.localStream.getTracks().forEach(track => track.stop());
    }
    peerConnection.current?.close();
    peerConnection.current = null;
  };

  useEffect(() => {
    setupWebSocketListeners();
    return () => {
      cleanupCall();
    };
  }, []);



  const initiateCall = async (recipientId: string, type: 'audio' | 'video') => {
    try {
      wsManager.initiateCall(recipientId, type);
      // Mock call data - in real app, would come from server response
      const mockCall: CallData = {
        id: `call-${Date.now()}`,
        caller: { id: 'current-user', name: 'You' },
        recipient: { id: recipientId, name: 'Recipient' },
        type,
        status: 'ringing',
      };
      dispatch({ type: 'CALL_START', payload: mockCall });
      await setupMediaStream(type === 'video');
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
    }
  };

  

  const rejectCall = () => {
    if (state.activeCall) {
      wsManager.rejectCall(state.activeCall.id);
      dispatch({ type: 'CALL_REJECT' });
      setTimeout(() => dispatch({ type: 'CALL_END' }), 2000);
    }
  };

  const endCall = () => {
    if (state.activeCall) {
      wsManager.endCall(state.activeCall.id);
      dispatch({ type: 'CALL_END' });
      cleanupCall();
    }
  };

  const setupMediaStream = async (withVideo: boolean) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: withVideo,
      });
      dispatch({ type: 'SET_STREAMS', payload: { local: stream } });
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: `Failed to access media devices: ${error.message}` });
    }
  };



  

  const toggleMute = () => {
    if (state.localStream) {
      state.localStream.getAudioTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
      dispatch({ type: 'TOGGLE_MUTE' });
    }
  };

  const toggleVideo = () => {
    if (state.localStream) {
      state.localStream.getVideoTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
      dispatch({ type: 'TOGGLE_VIDEO' });
    }
  };

  const clearError = () => {
    dispatch({ type: 'CLEAR_ERROR' });
  };

  
  return (
    <CallContext.Provider
      value={{
        ...state,
        initiateCall,
        acceptCall,
        rejectCall,
        endCall,
        toggleMute,
        toggleVideo,
        clearError,
      }}
    >
      {children}
    </CallContext.Provider>
  );
};


export const useCall = () => {
  const context = useContext(CallContext);
  if (context === undefined) {
    throw new Error('useCall must be used within a CallProvider');
  }
  return context;
};
