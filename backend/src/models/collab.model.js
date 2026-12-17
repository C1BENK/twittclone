import mongoose from "mongoose";

const collabSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minLength: 3,
      maxLength: 100,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minLength: 5,
      maxLength: 800,
    },
    rolesNeeded: {
      type: [String],
      default: [],
    },
    skills: {
      type: [String],
      default: [],
    },
    projectUrl: {
      type: String,
      default: "",
      trim: true,
      maxLength: 200,
    },
    status: {
      type: String,
      enum: ["open", "closed"],
      default: "open",
    },
    interested: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    interestedCount: {
      type: Number,
      default: 0,
      min: 0,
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

collabSchema.index({ createdAt: -1 });

const Collab = mongoose.model("Collab", collabSchema);

export default Collab;
