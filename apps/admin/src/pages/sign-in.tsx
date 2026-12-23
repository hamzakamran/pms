import { useQuery } from '@tanstack/react-query';
import { Navigate } from 'react-router';
import { GoogleButton } from '@/features/auth/google-button';
import { useMe, useSignIn } from '@/features/auth/use-auth';
import { api } from '@/lib/api';

export function SignInPage() {
  const { data: user } = useMe();
  const config = useQuery({
    queryKey: ['auth-config'],
    queryFn: () => api.get<{ googleClientId: string }>('/auth/config'),
    staleTime: Infinity,
  });
  const signIn = useSignIn();
  const error = signIn.error ?? config.error;

  if (user) return <Navigate to="/" replace />;

  return (
    <main className="grid min-h-dvh content-center justify-items-center bg-card p-6">
      <div className="grid w-full max-w-[280px] gap-6">
        <div className="grid gap-2">
          <h1 className="text-3xl font-semibold tracking-tight text-balance">Property manager</h1>
          <p className="text-muted-foreground">
            Sign in with the Google account you were invited with.
          </p>
        </div>
        {config.data && (
          <GoogleButton clientId={config.data.googleClientId} onCredential={signIn.mutate} />
        )}
        {signIn.isPending && <p role="status">Signing in…</p>}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error.message}
          </p>
        )}
      </div>
    </main>
  );
}
