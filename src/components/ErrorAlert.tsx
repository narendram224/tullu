import { Button } from '@/components/ui/button';
import { AlertCircle, RefreshCw, X } from 'lucide-react';
// import { toast } from 'sonner';

interface ErrorAlertProps {
  error: string;
  onRetry?: () => void;
  onClose?: () => void;
}

export function ErrorAlert({ error, onRetry, onClose }: ErrorAlertProps) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-card rounded-lg shadow-lg p-6 max-w-md w-full">
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-destructive mt-0.5" />
          <div className="flex-1">
            <h3 className="font-semibold text-foreground">Something went wrong</h3>
            <p className="text-sm text-muted-foreground mt-1">{error}</p>
          </div>
          {onClose && (
            <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
        <div className="flex gap-2 mt-4">
          {onRetry && (
            <Button onClick={onRetry} className="flex-1" variant="wa">
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          )}
          <Button onClick={onClose} variant="outline" className="flex-1">
            Dismiss
          </Button>
        </div>
      </div>
    </div>
  );
}