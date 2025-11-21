import { useChat } from '@/context/ChatContext';
import { useCall } from '@/context/CallContext';
import { CallNotification } from '@/components/CallNotification';
import { VideoCallOverlay } from '@/components/VideoCallOverlay';
import { ConnectionStatus } from '@/components/ConnectionStatus';

export default function MainLayout({ children }: { children: React.ReactNode }) { 
  const { connectionStatus } = useChat();
  const { activeCall, callStatus } = useCall();



  return (
    <div className="flex h-screen overflow-hidden">
      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {children}
      </div>

      {/* Global Components */}
      {activeCall && callStatus === 'ringing' && <CallNotification />}
      {activeCall && callStatus === 'accepted' && <VideoCallOverlay />}
      {connectionStatus !== 'connected' && <ConnectionStatus />}
    </div>
  );
}