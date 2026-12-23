import { HttpError } from './http-error';
import { PropertyModel } from '../models/property';

/** New records can only be added to a property that isn't archived. */
export async function requireActiveProperty(propertyId: string) {
  if (!(await PropertyModel.exists({ _id: propertyId, archivedAt: null }))) {
    throw new HttpError(400, 'This property is archived or no longer exists', {
      propertyId: 'Choose an active property',
    });
  }
}
