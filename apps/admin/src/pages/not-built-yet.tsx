import { PageHeader } from '@/layout/page-header';

/** Stands in for sections planned in later build steps. */
export function NotBuiltYetPage({ title }: { title: string }) {
  return (
    <>
      <PageHeader title={title} />
      <p className="text-muted-foreground">This section hasn't been built yet.</p>
    </>
  );
}
