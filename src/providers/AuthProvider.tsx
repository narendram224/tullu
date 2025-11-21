import { useCallback, useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useChatStore } from '@/store/chatStore';
import { useCallStore } from '@/store/callStore';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuthStore();
  const { initialize: initializeChat, cleanup: cleanupChat } = useChatStore();
  const { 
    destroyPeerConnection,
    cleanupStreams 
  } = useCallStore();
  // Cleanup call services function
  const cleanupCallServices = useCallback(() => {
    destroyPeerConnection();
    cleanupStreams();
  }, [destroyPeerConnection, cleanupStreams]);

  useEffect(() => {
    if (isAuthenticated && user) {
      console.log('Auth Provider: User is authenticated, initializing services...');
      
      // Initialize chat functionality
      initializeChat();
      
      // Initialize WebRTC functionality (no user ID needed for pure WebRTC)
      // We just need to set up the WebSocket listeners which are already set up
      console.log('Auth Provider: WebRTC call service ready');

    } else {
      console.log('Auth Provider: User is not authenticated, cleaning up services...');
      
      // Cleanup both services
      cleanupChat();
      cleanupCallServices();
    }
  }, [isAuthenticated, user, initializeChat, cleanupChat, cleanupCallServices]);

  

  // Handle cleanup on unmount or auth changes
  useEffect(() => {
    return () => {
      if (!isAuthenticated) {
        cleanupCallServices();
      }
    };
  }, [isAuthenticated, cleanupCallServices]);

  return <>{children}</>;
}