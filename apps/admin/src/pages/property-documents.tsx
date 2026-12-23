import { DOCUMENT_CATEGORIES, DOCUMENT_CATEGORY_LABELS, type DocumentCategory } from '@pms/shared';
import { useState } from 'react';
import { ArchivedList } from '@/components/archived-list';
import { EmptyState } from '@/components/empty-state';
import { FilterTabs } from '@/components/filter-tabs';
import { FormDialog } from '@/components/form-dialog';
import { QueryStatus } from '@/components/query-status';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { DocumentList } from '@/features/documents/document-list';
import { UploadForm } from '@/features/documents/upload-form';
import { useDocuments } from '@/features/documents/use-documents';
import { TabToolbar, useTabProperty } from './property';

export function PropertyDocuments() {
  const property = useTabProperty();
  const query = useDocuments(property.id);
  const [filter, setFilter] = useState<DocumentCategory | 'all'>('all');
  const active = query.data?.filter((document) => !document.archivedAt);
  const archived = query.data?.filter((document) => document.archivedAt) ?? [];

  const options = [
    { value: 'all' as const, label: 'All', count: active?.length ?? 0 },
    ...DOCUMENT_CATEGORIES.map((value) => ({
      value,
      label: DOCUMENT_CATEGORY_LABELS[value],
      count: active?.filter(({ category }) => category === value).length ?? 0,
    })).filter(({ count }) => count > 0),
  ];
  // Archiving or moving a document can empty the category being shown.
  const shownFilter = options.some(({ value }) => value === filter) ? filter : 'all';
  const shown = active
    ?.filter(({ category }) => shownFilter === 'all' || category === shownFilter)
    .sort(
      (a, b) => DOCUMENT_CATEGORIES.indexOf(a.category) - DOCUMENT_CATEGORIES.indexOf(b.category),
    );

  return (
    <>
      <TabToolbar>
        {shown && shown.length > 0 && (
          <div className="min-w-0 flex-1 max-md:order-last max-md:basis-full">
            <FilterTabs
              label="Filter by category"
              options={options}
              value={shownFilter}
              onChange={setFilter}
            />
          </div>
        )}
        <CanEdit>
          <FormDialog
            title="Upload documents"
            description="PDF, photo, Word, Excel, CSV or text files, up to 25 MB each."
            trigger={<Button>Upload documents</Button>}
          >
            {(close) => <UploadForm propertyId={property.id} onDone={close} />}
          </FormDialog>
        </CanEdit>
      </TabToolbar>
      <QueryStatus query={query} loading="Loading documents…" />
      {active?.length === 0 && (
        <EmptyState title="Nothing filed yet">
          Upload the deed, leases, receipts or photos for this property.
        </EmptyState>
      )}
      <div className="grid gap-6">
        {shown && shown.length > 0 && (
          <DocumentList key={shownFilter} label="Documents" documents={shown} />
        )}
        <ArchivedList count={archived.length}>
          <DocumentList label="Archived documents" documents={archived} archived />
        </ArchivedList>
      </div>
    </>
  );
}
