import mongoose from "mongoose";

const snippetSchema = new mongoose.Schema(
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
      default: "",
      trim: true,
      maxLength: 280,
    },
    language: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxLength: 24,
    },
    code: {
      type: String,
      required: true,
      trim: true,
      maxLength: 8000,
    },
    tags: {
      type: [String],
      default: [],
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    likesCount: {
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

snippetSchema.index({ createdAt: -1 });
snippetSchema.index({ language: 1, createdAt: -1 });

const Snippet = mongoose.model("Snippet", snippetSchema);

export default Snippet;
