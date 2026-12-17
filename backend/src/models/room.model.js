import mongoose from "mongoose";

export const ROOM_TOPICS = ["python", "javascript", "backend", "frontend", "general"];

const roomSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minLength: 3,
      maxLength: 40,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxLength: 160,
    },
    topic: {
      type: String,
      enum: ROOM_TOPICS,
      default: "general",
    },
    accent: {
      type: String,
      default: "#7c5cff",
    },
    icon: {
      type: String,
      default: "chatbubbles",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    messagesCount: {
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

roomSchema.index({ createdAt: 1 });

const Room = mongoose.model("Room", roomSchema);

export default Room;
