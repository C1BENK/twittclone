import mongoose from "mongoose";

export const CONTRIBUTION_CATEGORIES = ["ui", "fitur", "bug", "lainnya"];

const contributionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minLength: 5,
      maxLength: 120,
    },
    body: {
      type: String,
      required: true,
      trim: true,
      minLength: 10,
      maxLength: 2000,
    },
    category: {
      type: String,
      enum: CONTRIBUTION_CATEGORIES,
      default: "ui",
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    votes: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

contributionSchema.index({ createdAt: -1 });

const Contribution = mongoose.model("Contribution", contributionSchema);

export default Contribution;
