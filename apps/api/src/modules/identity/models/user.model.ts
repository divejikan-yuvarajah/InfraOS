import mongoose, { Schema } from "mongoose";
import { USER_STATUSES } from "@infraos/shared-types";

export type UserDocument = mongoose.InferSchemaType<typeof userSchema> & {
  _id: mongoose.Types.ObjectId;
  displayName: string;
};

const userSchema = new Schema(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "email must be a valid address"],
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
      minlength: 20,
    },
    roleId: {
      type: Schema.Types.ObjectId,
      ref: "Role",
      required: true,
      index: true,
    },
    agencyId: {
      type: Schema.Types.ObjectId,
      ref: "Agency",
      default: null,
      index: true,
    },
    status: {
      type: String,
      required: true,
      enum: USER_STATUSES,
      default: "PENDING",
      index: true,
    },
    emailVerified: {
      type: Boolean,
      required: true,
      default: false,
    },
    credentialEpoch: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    department: {
      type: String,
      trim: true,
      default: null,
    },
    designation: {
      type: String,
      trim: true,
      default: null,
    },
    organizationCode: {
      type: String,
      trim: true,
      default: null,
    },
    organizationName: {
      type: String,
      trim: true,
      default: null,
    },
    requestedResponsibility: {
      type: String,
      trim: true,
      default: null,
    },
    registrationRequestId: {
      type: Schema.Types.ObjectId,
      ref: "RegistrationRequest",
      default: null,
    },
    /**
     * Contractor organisation membership (N users : 1 Contractor). Only meaningful for CONTRACTOR-role accounts and only ever
     * written by the audited admin link operation or the verified-mapping migration. Never inferred from email or name.
     * Null/absent means unlinked, which resolves to MATCH_NONE (fail closed).
     */
    contractorId: {
      type: Schema.Types.ObjectId,
      ref: "Contractor",
      default: null,
    },
  },
  {
    timestamps: true,
    strict: true,
    collection: "users",
    toJSON: {
      virtuals: true,
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  },
);

userSchema.index({ contractorId: 1 }, { sparse: true, name: "user_contractor_id_sparse" });

userSchema.virtual("displayName").get(function displayName(this: {
  firstName: string;
  lastName: string;
}) {
  return `${this.firstName} ${this.lastName}`.trim();
});

export const User =
  (mongoose.models.User as mongoose.Model<UserDocument> | undefined) ??
  mongoose.model<UserDocument>("User", userSchema);
