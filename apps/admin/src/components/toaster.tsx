import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { Toast } from 'radix-ui';
import { Button } from '@/components/ui/button';
import { dismissToast, useToasts } from '@/lib/toast';

/** Shows messages from `showToast`. Sits above the bottom bar on phones. */
export function Toaster() {
  const toasts = useToasts();
  return (
    <Toast.Provider duration={5000} swipeDirection="down">
      {toasts.map(({ id, message, tone, action }) => (
        <Toast.Root
          key={id}
          type={tone === 'error' ? 'foreground' : 'background'}
          duration={tone === 'error' || action ? 8000 : undefined}
          onOpenChange={(open) => !open && dismissToast(id)}
          className="flex items-center gap-2.5 rounded-lg border border-border-strong bg-card py-1.5 pr-1.5 pl-3.5 shadow-popover duration-150 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-2"
        >
          {tone === 'error' ? (
            <CircleAlert className="size-4 shrink-0 text-destructive" aria-hidden />
          ) : (
            <CircleCheck className="size-4 shrink-0 text-success" aria-hidden />
          )}
          <Toast.Description className="min-w-0 flex-1 py-1 text-sm">{message}</Toast.Description>
          {action && (
            <Toast.Action asChild altText={action.label}>
              <Button
                variant="ghost"
                size="sm"
                className="text-foreground"
                onClick={action.onClick}
              >
                {action.label}
              </Button>
            </Toast.Action>
          )}
          <Toast.Close asChild>
            <Button variant="ghost" size="icon" aria-label="Dismiss">
              <X aria-hidden />
            </Button>
          </Toast.Close>
        </Toast.Root>
      ))}
      <Toast.Viewport className="fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-60 grid gap-2 outline-none md:inset-x-auto md:right-6 md:bottom-6 md:w-96" />
    </Toast.Provider>
  );
}
