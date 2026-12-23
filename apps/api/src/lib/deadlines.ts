import {
  daysUntil,
  type Deadline,
  formatHome,
  formatStreet,
  INSURANCE_TYPE_LABELS,
  isOccupied,
  MAX_REMINDER_DAYS,
} from '@pms/shared';
import { OwnerModel } from '../models/owner';
import { PropertyModel } from '../models/property';
import { loadPolicies } from './insurance';
import { loadLeases } from './leases';
import { today } from './today';

/**
 * Leases, insurance and LLC filings that are overdue or due within the longest reminder period,
 * soonest first. Leaves out anything already renewed or replaced.
 */
export async function loadDeadlines(): Promise<Deadline[]> {
  const [leases, policies, properties, owners] = await Promise.all([
    loadLeases(),
    loadPolicies(),
    PropertyModel.find({ archivedAt: null }),
    OwnerModel.find({ type: 'llc', archivedAt: null, nextFilingDate: { $exists: true } }),
  ]);
  const now = today();
  const deadlines: Deadline[] = [];
  const add = (deadline: Omit<Deadline, 'daysLeft'>) => {
    const daysLeft = daysUntil(deadline.date, now);
    if (daysLeft <= MAX_REMINDER_DAYS) deadlines.push({ ...deadline, daysLeft });
  };

  for (const lease of leases) {
    if (lease.archivedAt || !lease.endDate || lease.renewedFrom || !isOccupied(lease.status)) {
      continue;
    }
    add({
      kind: 'lease',
      recordId: lease.id,
      date: lease.endDate,
      name: formatHome(lease),
      detail: lease.tenants.map((tenant) => tenant.name).join(', '),
      path: `/leases/${lease.id}`,
    });
  }
  const streetByProperty = new Map(
    properties.map((property) => [property._id.toString(), formatStreet(property.address)]),
  );
  for (const policy of policies) {
    const street = streetByProperty.get(policy.propertyId);
    if (policy.archivedAt || policy.replaced || !street) continue;
    add({
      kind: 'insurance',
      recordId: policy.id,
      date: policy.endDate,
      name: street,
      detail: `${INSURANCE_TYPE_LABELS[policy.type]}, ${policy.insurer}`,
      path: `/properties/${policy.propertyId}/insurance`,
    });
  }
  for (const owner of owners) {
    if (!owner.nextFilingDate) continue;
    const id = owner._id.toString();
    add({
      kind: 'filing',
      recordId: id,
      date: owner.nextFilingDate,
      name: owner.name,
      detail: owner.formationState ? `Formed in ${owner.formationState}` : 'LLC filing',
      path: `/owners/${id}`,
    });
  }
  return deadlines.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
}
