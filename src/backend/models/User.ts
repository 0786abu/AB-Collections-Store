import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose';

const otpSchema = new Schema(
  {
    digest: { type: String, required: true },
    challengeId: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
  },
  { _id: false },
);

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    password: { type: String, required: true, select: false },
    displayName: { type: String, default: '', maxlength: 80 },
    addresses: {
      type: [
        {
          label: { type: String, maxlength: 40 },
          name: { type: String, maxlength: 80 },
          phone: { type: String, maxlength: 25 },
          street: { type: String, maxlength: 200 },
          city: { type: String, maxlength: 80 },
          province: { type: String, maxlength: 80 },
          postcode: { type: String, maxlength: 12 },
          isDefault: { type: Boolean, default: false },
        },
      ],
      default: [],
    },
    phone: { type: String, default: '', maxlength: 25 },
    city: { type: String, default: '', maxlength: 80 },
    province: { type: String, default: '', maxlength: 80 },
    avatar: { type: String, default: '', maxlength: 2048 },
    avatarPublicId: { type: String, default: '', maxlength: 300, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    active: { type: Boolean, default: true },
    emailVerified: { type: Boolean, default: false },
    tokenVersion: { type: Number, default: 0, select: false },
    profileVersion: { type: Number, default: 0 },
    signupOtp: { type: otpSchema, select: false },
    resetOtp: { type: otpSchema, select: false },
  },
  { timestamps: true },
);

export type UserRecord = InferSchemaType<typeof userSchema>;
if (mongoose.models.User && !mongoose.models.User.schema.path('addresses'))
  mongoose.deleteModel('User');
const User: Model<UserRecord> =
  (mongoose.models.User as Model<UserRecord> | undefined) ||
  mongoose.model<UserRecord>('User', userSchema);

export default User;
