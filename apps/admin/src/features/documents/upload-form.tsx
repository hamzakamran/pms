import {
  ACCEPTED_EXTENSIONS,
  contentTypeFor,
  DOCUMENT_CATEGORIES,
  DOCUMENT_CATEGORY_LABELS,
  type DocumentCategory,
  MAX_FILE_BYTES,
} from '@pms/shared';
import { useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { FormError, FormFooter } from '@/components/form-dialog';
import { FormField } from '@/components/form-field';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { plural } from '@/lib/format';
import { showToast } from '@/lib/toast';
import { documentsKey, uploadFile } from './use-documents';

type Failure = { file: File; reason: string };

function checkFile(file: File): string | null {
  if (!contentTypeFor(file.name)) return "This type of file isn't supported";
  if (file.size === 0) return 'This file is empty';
  if (file.size > MAX_FILE_BYTES) return 'Files can be up to 25 MB';
  return null;
}

type Props = {
  propertyId: string;
  /** Attaches the files to a work order as well. */
  workOrderId?: string;
  /** The category chosen at first. */
  initialCategory?: DocumentCategory;
  onDone: () => void;
};

export function UploadForm({ propertyId, workOrderId, initialCategory, onDone }: Props) {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState<DocumentCategory | ''>(initialCategory ?? '');
  const [files, setFiles] = useState<File[]>([]);
  const [failures, setFailures] = useState<Failure[]>([]);
  const [progress, setProgress] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);

  const categoryError = showErrors && !category ? 'Choose a category' : undefined;
  const filesError = showErrors && files.length === 0 ? 'Choose at least one file' : undefined;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setShowErrors(true);
    if (!category || files.length === 0) return;

    const failed: Failure[] = [];
    for (const [index, file] of files.entries()) {
      setProgress(`Uploading ${index + 1} of ${files.length}…`);
      try {
        const problem = checkFile(file);
        if (problem) throw new Error(problem);
        await uploadFile({ propertyId, workOrderId, category }, file);
      } catch (error) {
        failed.push({ file, reason: error instanceof Error ? error.message : 'Upload failed' });
      }
    }
    setProgress(null);
    await queryClient.invalidateQueries({ queryKey: documentsKey(propertyId) });
    const uploaded = files.length - failed.length;
    if (uploaded > 0) showToast(`${plural(uploaded, 'file')} uploaded`);
    if (failed.length === 0) return onDone();
    // Only the failed files stay selected, so trying again doesn't upload the others twice.
    setFailures(failed);
    setFiles(failed.map(({ file }) => file));
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <FormField label="Category" error={categoryError}>
        {(control) => (
          <NativeSelect
            {...control}
            value={category}
            disabled={progress !== null}
            onChange={(event) => setCategory(event.target.value as DocumentCategory | '')}
          >
            <option value="">Choose a category</option>
            {DOCUMENT_CATEGORIES.map((value) => (
              <option key={value} value={value}>
                {DOCUMENT_CATEGORY_LABELS[value]}
              </option>
            ))}
          </NativeSelect>
        )}
      </FormField>
      <FormField label="Files" error={filesError}>
        {(control) => (
          <Input
            {...control}
            type="file"
            multiple
            accept={ACCEPTED_EXTENSIONS.join(',')}
            disabled={progress !== null}
            className="h-auto py-2 pl-2 md:h-auto md:py-1 md:pl-1"
            onChange={(event) => {
              setFiles([...(event.target.files ?? [])]);
              setFailures([]);
            }}
          />
        )}
      </FormField>
      {failures.length > 0 && (
        <FormError>
          <p>{plural(failures.length, "file wasn't", "files weren't")} uploaded:</p>
          <ul className="list-disc pl-5">
            {failures.map(({ file, reason }, index) => (
              <li key={index} className="break-words">
                {file.name}: {reason}
              </li>
            ))}
          </ul>
        </FormError>
      )}
      <FormFooter
        submitLabel={progress ?? (failures.length > 0 ? 'Try again' : 'Upload')}
        pending={progress !== null}
      />
      <p role="status" className="sr-only">
        {progress}
      </p>
    </form>
  );
}
