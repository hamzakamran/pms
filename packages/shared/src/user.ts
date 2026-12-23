import { z } from 'zod';
import { emailSchema, nameSchema } from './common';

/** Ordered from least to most access. */
export const ROLES = ['viewer', 'manager', 'admin'] as const;
export const roleSchema = z.enum(ROLES);
export type Role = z.infer<typeof roleSchema>;

export const ROLE_LABELS: Record<Role, string> = {
  viewer: 'Read-only',
  manager: 'Manager',
  admin: 'Admin',
};

/** True when `role` has at least the access of `minimum`. */
export const hasRole = (role: Role, minimum: Role) => ROLES.indexOf(role) >= ROLES.indexOf(minimum);

export const inviteUserSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  role: roleSchema,
});
export type InviteUserInput = z.infer<typeof inviteUserSchema>;

export const updateUserSchema = z
  .object({ role: roleSchema, disabled: z.boolean() })
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'Nothing to update');
export type UpdateUserInput = z.infer<typeof updateUserSchema>;

export const googleSignInSchema = z.object({ credential: z.string().min(1) });

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  pictureUrl: string | null;
  status: 'invited' | 'active' | 'disabled';
  lastSignInAt: string | null;
};
