import {
  DOCUMENT_CATEGORIES,
  DOCUMENT_CATEGORY_LABELS,
  documentInputSchema,
  type PropertyDocument,
} from '@pms/shared';
import { Download, Pencil } from 'lucide-react';
import { ArchiveButton } from '@/components/archive-button';
import { FormBody, FormDialog } from '@/components/form-dialog';
import { SelectField, TextField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { formatFileSize, formatMoment } from '@/lib/format';
import { useApiForm } from '@/lib/use-api-form';
import { documentsKey, fileUrl, useUpdateDocument } from './use-documents';

function DocumentForm({ document, onSaved }: { document: PropertyDocument; onSaved: () => void }) {
  const updateDocument = useUpdateDocument(document);
  const { form, onSubmit } = useApiForm({
    schema: documentInputSchema,
    defaultValues: document,
    save: async (input) => {
      await updateDocument.mutateAsync(input);
      onSaved();
    },
  });
  return (
    <FormBody form={form} onSubmit={onSubmit} submitLabel="Save changes">
      <TextField form={form} name="name" label="Name" />
      <SelectField
        form={form}
        name="category"
        label="Category"
        options={DOCUMENT_CATEGORIES.map((value) => ({
          value,
          label: DOCUMENT_CATEGORY_LABELS[value],
        }))}
      />
    </FormBody>
  );
}

export function DocumentRow({ document }: { document: PropertyDocument }) {
  const { id, name, propertyId } = document;
  const archive = {
    path: `/documents/${id}`,
    refresh: [documentsKey(propertyId)],
    what: 'document',
  };
  return (
    <li className="flex items-center gap-2 p-2 pl-4">
      <div className="min-w-0 flex-1">
        <a
          href={fileUrl(id)}
          target="_blank"
          rel="noreferrer"
          className="block py-1 font-medium break-words underline-offset-4 hover:underline"
        >
          {name}
        </a>
        <p className="text-sm text-muted-foreground">
          {formatMoment(document.uploadedAt)}, {formatFileSize(document.sizeBytes)}, added by{' '}
          {document.uploadedByName}
        </p>
      </div>
      <Button asChild variant="ghost" size="icon">
        <a href={fileUrl(id, { download: true })} aria-label={`Download ${name}`}>
          <Download aria-hidden />
        </a>
      </Button>
      <CanEdit>
        {document.archivedAt ? (
          <ArchiveButton {...archive} archived name={name} />
        ) : (
          <FormDialog
            title="Edit document"
            trigger={
              <Button variant="ghost" size="icon" aria-label={`Edit ${name}`}>
                <Pencil aria-hidden />
              </Button>
            }
          >
            {(close) => (
              <>
                <DocumentForm document={document} onSaved={close} />
                <ArchiveButton {...archive} archived={false} onDone={close} />
              </>
            )}
          </FormDialog>
        )}
      </CanEdit>
    </li>
  );
}
