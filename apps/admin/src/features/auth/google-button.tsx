import { useEffect, useRef, useState } from 'react';

type GoogleIdentity = {
  initialize(options: {
    client_id: string;
    callback: (response: { credential: string }) => void;
  }): void;
  renderButton(parent: HTMLElement, options: Record<string, string | number>): void;
};

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } };
  }
}

const SCRIPT_URL = 'https://accounts.google.com/gsi/client';
let loading: Promise<void> | undefined;

function loadGoogle() {
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      loading = undefined;
      script.remove();
      reject(new Error('Google sign-in failed to load'));
    };
    document.head.append(script);
  });
  return loading;
}

type Props = { clientId: string; onCredential: (credential: string) => void };

export function GoogleButton({ clientId, onCredential }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadGoogle().then(
      () => {
        const google = window.google?.accounts.id;
        if (cancelled || !google || !container.current) return;
        google.initialize({
          client_id: clientId,
          callback: ({ credential }) => onCredential(credential),
        });
        google.renderButton(container.current, {
          theme: 'outline',
          size: 'large',
          text: 'signin_with',
          width: 280,
        });
      },
      () => !cancelled && setFailed(true),
    );
    return () => {
      cancelled = true;
    };
  }, [clientId, onCredential]);

  if (failed) {
    return (
      <p role="alert" className="text-sm text-destructive">
        Google sign-in didn't load. Check your connection or ad blocker, then reload the page.
      </p>
    );
  }
  return <div ref={container} className="h-11" />;
}
