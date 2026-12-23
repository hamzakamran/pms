import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError } from './api';

/** Shows the API's field errors beside their inputs, and anything else at the top of the form. */
export function applyApiError<T extends FieldValues>(error: unknown, setError: UseFormSetError<T>) {
  const fields = error instanceof ApiError ? Object.entries(error.fields) : [];
  for (const [name, message] of fields) setError(name as Path<T>, { message });
  if (fields.length === 0) {
    setError('root', { message: error instanceof Error ? error.message : 'Something went wrong' });
  }
}
