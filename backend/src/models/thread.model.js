import mongoose from "mongoose";

import { ROOM_TOPICS } from "./room.model.js";

const threadSchema = new mongoose.Schema(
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
      minLength: 5,
      maxLength: 140,
    },
    body: {
      type: String,
      required: true,
      trim: true,
      minLength: 5,
      maxLength: 5000,
    },
    category: {
      type: String,
      enum: ROOM_TOPICS,
      default: "general",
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
    repliesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    viewsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isSolved: {
      type: Boolean,
      default: false,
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

threadSchema.index({ createdAt: -1 });
threadSchema.index({ category: 1, createdAt: -1 });

const Thread = mongoose.model("Thread", threadSchema);

export default Thread;
