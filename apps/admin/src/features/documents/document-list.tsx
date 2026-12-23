import {
  DOCUMENT_CATEGORIES,
  DOCUMENT_CATEGORY_LABELS,
  documentInputSchema,
  type PropertyDocument,
} from '@pms/shared';
import { Download, Pencil } from 'lucide-react';
import { ArchiveButton } from '@/components/archive-button';
import { type Column, DataTable } from '@/components/data-table';
import { FormBody, FormDialog, FormExtra } from '@/components/form-dialog';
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
    saved: 'Document updated',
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

function DocumentActions({ document }: { document: PropertyDocument }) {
  const { id, name, propertyId } = document;
  const archive = {
    path: `/documents/${id}`,
    refresh: [documentsKey(propertyId)],
    what: 'document',
  };
  return (
    <span className="flex items-center justify-end">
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
                <FormExtra>
                  <ArchiveButton {...archive} archived={false} onDone={close} />
                </FormExtra>
              </>
            )}
          </FormDialog>
        )}
      </CanEdit>
    </span>
  );
}

const columnsFor = (archived: boolean): Column<PropertyDocument>[] => [
  {
    key: 'name',
    header: 'Name',
    phone: 'title',
    sort: ({ name }) => name,
    cell: ({ id, name }) => (
      <a
        href={fileUrl(id)}
        target="_blank"
        rel="noreferrer"
        className="focus-ring rounded-sm font-medium underline-offset-3 hover:underline"
      >
        {name}
      </a>
    ),
  },
  {
    key: 'summary',
    header: 'Details',
    phone: 'meta',
    phoneOnly: true,
    cell: (document) =>
      `${DOCUMENT_CATEGORY_LABELS[document.category]}, ${formatMoment(document.uploadedAt)}, ${formatFileSize(document.sizeBytes)}, added by ${document.uploadedByName}`,
  },
  {
    key: 'category',
    header: 'Category',
    phone: 'hidden',
    width: 'md:w-36',
    sort: ({ category }) => DOCUMENT_CATEGORIES.indexOf(category),
    cell: ({ category }) => DOCUMENT_CATEGORY_LABELS[category],
  },
  {
    key: 'uploaded',
    header: 'Added',
    phone: 'hidden',
    width: 'md:w-32',
    sort: ({ uploadedAt }) => uploadedAt,
    cell: ({ uploadedAt }) => formatMoment(uploadedAt),
  },
  {
    key: 'by',
    header: 'Added by',
    phone: 'hidden',
    needs: 'medium',
    width: 'md:w-40',
    sort: ({ uploadedByName }) => uploadedByName,
    cell: ({ uploadedByName }) => uploadedByName,
  },
  {
    key: 'size',
    header: 'Size',
    phone: 'hidden',
    align: 'right',
    needs: 'medium',
    width: 'md:w-24',
    sort: ({ sizeBytes }) => sizeBytes,
    cell: ({ sizeBytes }) => formatFileSize(sizeBytes),
  },
  {
    key: 'actions',
    header: 'Download or edit',
    hideHeader: true,
    phone: 'action',
    align: 'right',
    width: archived ? 'md:w-56' : 'md:w-24',
    cell: (document) => <DocumentActions document={document} />,
  },
];

type DocumentListProps = { label: string; documents: PropertyDocument[]; archived?: boolean };

export const DocumentList = ({ label, documents, archived = false }: DocumentListProps) => (
  <DataTable
    label={label}
    columns={columnsFor(archived)}
    rows={documents}
    rowKey={({ id }) => id}
  />
);
