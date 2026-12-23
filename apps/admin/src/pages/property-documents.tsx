import { DOCUMENT_CATEGORIES, DOCUMENT_CATEGORY_LABELS } from '@pms/shared';
import { ArchivedList } from '@/components/archived-list';
import { Section } from '@/components/details';
import { FormDialog } from '@/components/form-dialog';
import { QueryStatus } from '@/components/query-status';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { DocumentRow } from '@/features/documents/document-row';
import { UploadForm } from '@/features/documents/upload-form';
import { useDocuments } from '@/features/documents/use-documents';
import { useTabProperty } from './property';

const listStyle = 'divide-y rounded-lg border bg-card';

export function PropertyDocuments() {
  const property = useTabProperty();
  const query = useDocuments(property.id);
  const active = query.data?.filter((document) => !document.archivedAt);
  const archived = query.data?.filter((document) => document.archivedAt) ?? [];

  return (
    <div className="grid gap-6">
      <CanEdit>
        <FormDialog
          title="Upload documents"
          description="PDF, photo, Word, Excel, CSV or text files, up to 25 MB each."
          trigger={<Button className="justify-self-start">Upload documents</Button>}
        >
          {(close) => <UploadForm propertyId={property.id} onDone={close} />}
        </FormDialog>
      </CanEdit>
      <QueryStatus query={query} loading="Loading documents…" />
      {active?.length === 0 && (
        <p className="text-muted-foreground">
          Nothing filed yet. Upload the deed, leases, receipts or photos for this property.
        </p>
      )}
      {active &&
        DOCUMENT_CATEGORIES.map((category) => {
          const documents = active.filter((document) => document.category === category);
          if (documents.length === 0) return null;
          return (
            <Section key={category} title={DOCUMENT_CATEGORY_LABELS[category]}>
              <ul className={listStyle}>
                {documents.map((document) => (
                  <DocumentRow key={document.id} document={document} />
                ))}
              </ul>
            </Section>
          );
        })}
      <ArchivedList count={archived.length}>
        <ul className={listStyle}>
          {archived.map((document) => (
            <DocumentRow key={document.id} document={document} />
          ))}
        </ul>
      </ArchivedList>
    </div>
  );
}
