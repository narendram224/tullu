import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Phone, Video, PhoneOff } from 'lucide-react';
import type { CallData } from '@/store/callStore';

interface IncomingCallModalProps {
  isOpen: boolean;
  call: CallData | null;
  onAccept: () => void;
  onReject: () => void;
}

export function IncomingCallModal({ isOpen, call, onAccept, onReject }: IncomingCallModalProps) {
  if (!call) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onReject()}>
      <DialogContent className="sm:max-w-md bg-white dark:bg-slate-900 border-0 shadow-2xl">
        <div className="flex flex-col items-center text-center p-8 space-y-6">
          {/* Caller Avatar */}
          <div className="relative">
            <Avatar className="h-24 w-24 ring-4 ring-wa-green/20">
              <AvatarImage src={call.caller.avatar} />
              <AvatarFallback className="text-2xl bg-gradient-to-br from-wa-green to-emerald-500 text-white">
                {call.caller.name?.[0]?.toUpperCase()}
              </AvatarFallback>
            </Avatar>
            {/* Pulsing ring animation */}
            <div className="absolute inset-0 rounded-full border-4 border-wa-green/30 animate-ping" />
          </div>

          {/* Caller Info */}
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {call.caller.name}
            </h2>
            <p className="text-slate-600 dark:text-slate-400">
              Incoming {call.type} call...
            </p>
          </div>

          {/* Call Controls */}
          <div className="flex gap-4 w-full">
            <Button
              onClick={onReject}
              className="flex-1 cursor-pointer bg-red-500 hover:bg-red-600 text-white h-14 rounded-full"
            >
              <PhoneOff className="h-6 w-6 mr-2" />
              Decline
            </Button>
            <Button
              onClick={onAccept}
              className="flex-1 bg-primary hover:bg-primary/90 text-white h-14 rounded-full cursor-pointer"
            >
              {call.type === 'audio' ? (
                <Phone className="h-6 w-6 mr-2" />
              ) : (
                <Video className="h-6 w-6 mr-2" />
              )}
              Accept
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}