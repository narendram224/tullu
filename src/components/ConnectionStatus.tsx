import { useChat } from '@/context/ChatContext';
import { Wifi, WifiOff, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export function ConnectionStatus() {
  const { connectionStatus } = useChat();

  if (connectionStatus === 'connected') return null;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50">
      <div
        className={cn(
          "flex items-center gap-2 px-4 py-2 rounded-full text-white",
          connectionStatus === 'connecting' && 'bg-yellow-500 animate-pulse',
          connectionStatus === 'disconnected' && 'bg-red-500'
        )}
      >
        {connectionStatus === 'connecting' ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : connectionStatus === 'disconnected' ? (
          <WifiOff className="h-4 w-4" />
        ) : (
          <Wifi className="h-4 w-4" />
        )}
        <span className="text-sm font-medium capitalize">
          {connectionStatus === 'connecting' ? 'Connecting...' : 'Disconnected'}
        </span>
      </div>
    </div>
  );
}