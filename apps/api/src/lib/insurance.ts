import type { Policy, PolicyStatus } from '@pms/shared';
import { PolicyModel, toPolicy } from '../models/policy';
import { today } from './today';

/** Every policy, latest end date first. Includes archived ones. */
export async function loadPolicies(): Promise<Policy[]> {
  const policies = await PolicyModel.find().sort({ endDate: -1 });
  const now = today();
  return policies.map((policy) => {
    let status: PolicyStatus = 'active';
    if (policy.startDate > now) status = 'upcoming';
    else if (policy.endDate < now) status = 'expired';
    const replaced = policies.some(
      (other) =>
        !other.archivedAt &&
        other.propertyId.equals(policy.propertyId) &&
        other.type === policy.type &&
        other.endDate > policy.endDate,
    );
    return toPolicy(policy, { status, replaced });
  });
}
