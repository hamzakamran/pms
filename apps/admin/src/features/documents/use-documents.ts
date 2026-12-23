import type {
  DocumentCategory,
  DocumentInput,
  PropertyDocument,
  StartUploadInput,
  UploadTarget,
} from '@pms/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

export const documentsKey = (propertyId: string) => ['documents', propertyId];

export const useDocuments = (propertyId: string) =>
  useQuery({
    queryKey: documentsKey(propertyId),
    queryFn: () => api.get<PropertyDocument[]>(`/properties/${propertyId}/documents`),
  });

export function useUpdateDocument({ id, propertyId }: PropertyDocument) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: DocumentInput) => api.put<PropertyDocument>(`/documents/${id}`, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: documentsKey(propertyId) }),
  });
}

/** Asks the API for an upload link, sends the file straight to storage, then confirms it. */
export async function uploadFile(
  target: { propertyId: string; workOrderId?: string; category: DocumentCategory },
  file: File,
) {
  const upload = await api.post<UploadTarget>('/documents', {
    ...target,
    name: file.name.replace(/\.[^.]+$/, ''),
    fileName: file.name,
    sizeBytes: file.size,
  } satisfies StartUploadInput);

  const stored = await fetch(upload.url, {
    method: 'PUT',
    headers: { 'Content-Type': upload.contentType },
    body: file,
  }).catch(() => null);
  if (!stored?.ok) throw new Error("The file couldn't be sent to storage. Try again.");

  return api.post<PropertyDocument>(`/documents/${upload.documentId}/complete`);
}

export const fileUrl = (id: string, options?: { download: boolean }) =>
  `/api/documents/${id}/file${options?.download ? '?download' : ''}`;
