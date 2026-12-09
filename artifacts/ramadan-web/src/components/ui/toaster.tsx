import { useToastContext } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

export function Toaster() {
  const { messages, dismiss } = useToastContext();
  return (
    <div className="fixed bottom-5 right-5 z-[120] flex w-[min(92vw,24rem)] flex-col gap-2" aria-live="polite">
      {messages.map((message) => (
        <div
          key={message.id}
          role={message.variant === 'destructive' ? 'alert' : 'status'}
          className={cn(
            'rounded-xl border bg-card p-4 text-card-foreground shadow-lg',
            message.variant === 'destructive' && 'border-destructive/50',
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-sm font-semibold">{message.title}</div>
              {message.description && <p className="mt-1 text-xs text-muted-foreground">{message.description}</p>}
            </div>
            <button type="button" aria-label="Dismiss notification" onClick={() => dismiss(message.id)} className="text-muted-foreground hover:text-foreground">×</button>
          </div>
        </div>
      ))}
    </div>
  );
}
