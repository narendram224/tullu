import { useCall } from '@/context/CallContext';
import { useAuth } from '@/hooks/useAuth';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Phone,
  Video,
  X,
  User,
} from 'lucide-react';
import { format } from 'date-fns';

export function CallNotification() {
  const { activeCall, acceptCall, rejectCall } = useCall();
  const { user } = useAuth();

  if (!activeCall) return null;

  const isIncoming = activeCall.recipient.id === user?.id;
  const caller = isIncoming ? activeCall.caller : activeCall.recipient;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md animate-slide-in">
        <div className="p-6 text-center">
          {/* Caller Info */}
          <div className="mb-6">
            <Avatar className="h-20 w-20 mx-auto mb-4">
              <AvatarImage src={caller.avatar} />
              <AvatarFallback>
                <User className="h-10 w-10" />
              </AvatarFallback>
            </Avatar>
            <h2 className="text-2xl font-semibold mb-2">{caller.name}</h2>
            <p className="text-muted-foreground">
              {isIncoming ? `Incoming ${activeCall.type} call` : 'Calling...'}
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              {format(new Date(), 'hh:mm a')}
            </p>
          </div>

          {/* Call Controls */}
          <div className="flex justify-center gap-4">
            {isIncoming ? (
              <>
                <Button
                  size="lg"
                  className="rounded-full w-16 h-16 bg-green-500 hover:bg-green-600"
                  onClick={acceptCall}
                >
                  <Phone className="h-6 w-6" />
                </Button>
                <Button
                  size="lg"
                  className="rounded-full w-16 h-16 bg-red-500 hover:bg-red-600"
                  onClick={rejectCall}
                >
                  <X className="h-6 w-6" />
                </Button>
              </>
            ) : (
              <Button
                size="lg"
                className="rounded-full w-16 h-16 bg-red-500 hover:bg-red-600"
                onClick={rejectCall}
              >
                <X className="h-6 w-6" />
              </Button>
            )}
          </div>

          {/* Call Type Indicator */}
          <div className="mt-6 flex justify-center">
            {activeCall.type === 'video' ? (
              <Video className="h-8 w-8 text-blue-500" />
            ) : (
              <Phone className="h-8 w-8 text-green-500" />
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}