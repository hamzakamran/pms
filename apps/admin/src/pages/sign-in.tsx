import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { Navigate } from 'react-router';
import { GoogleButton } from '@/features/auth/google-button';
import { useMe, useSignIn } from '@/features/auth/use-auth';
import { BrandMark } from '@/layout/brand';
import { api } from '@/lib/api';

/** Which windows of the facade are lit, floor by floor. */
const FLOORS = ['0110100', '1101110', '0111011', '1110110', '1011111', '1111101'];

/** The product's mark drawn at the size of a building. */
function Facade() {
  return (
    <div
      aria-hidden
      className="hidden items-end justify-center overflow-hidden bg-primary px-12 pt-16 lg:flex"
    >
      <div className="grid w-full max-w-md grid-cols-7 gap-x-5 gap-y-7 border-x border-t border-sage px-8 pt-10 pb-14">
        {FLOORS.flatMap((floor, row) =>
          [...floor].map((lit, column) => (
            <span
              key={`${row}-${column}`}
              className={cn(
                'aspect-[2/3] border border-sage',
                lit === '1' && 'border-primary-soft bg-primary-soft',
              )}
            />
          )),
        )}
      </div>
    </div>
  );
}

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
    <main className="grid min-h-dvh lg:grid-cols-2">
      <title>Sign in | Property manager</title>
      <div className="grid content-center justify-items-center p-6">
        <div className="grid w-full max-w-[280px] gap-8">
          <BrandMark className="size-10" />
          <div className="grid gap-2">
            <h1 className="type-display">Property manager</h1>
            <p className="text-pretty text-muted-foreground">
              Sign in with the Google account you were invited with.
            </p>
          </div>
          {config.data && (
            <GoogleButton clientId={config.data.googleClientId} onCredential={signIn.mutate} />
          )}
          {signIn.isPending && <p role="status">Signing in…</p>}
          {error && (
            <p role="alert" className="text-destructive">
              {error.message}
            </p>
          )}
        </div>
      </div>
      <Facade />
    </main>
  );
}
