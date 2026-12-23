import { ROLES, type User } from '@pms/shared';
import { type HydratedDocument, type InferSchemaType, model, Schema } from 'mongoose';

const userSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    role: { type: String, enum: ROLES, required: true },
    disabled: { type: Boolean, required: true, default: false },
    // Set on first sign-in. Until then the user is only invited.
    googleId: { type: String, unique: true, sparse: true },
    pictureUrl: String,
    lastSignInAt: Date,
  },
  { timestamps: true },
);

export type UserDoc = HydratedDocument<InferSchemaType<typeof userSchema>>;
export const UserModel = model('User', userSchema);

export const toUser = (doc: UserDoc): User => ({
  id: doc._id.toString(),
  name: doc.name,
  email: doc.email,
  role: doc.role,
  pictureUrl: doc.pictureUrl ?? null,
  status: doc.disabled ? 'disabled' : doc.googleId ? 'active' : 'invited',
  lastSignInAt: doc.lastSignInAt?.toISOString() ?? null,
});
