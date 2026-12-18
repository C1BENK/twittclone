import mongoose from "mongoose";

const roomMessageSchema = new mongoose.Schema(
  {
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      default: "",
      trim: true,
      maxLength: 2000,
    },
    code: {
      type: String,
      default: "",
      maxLength: 6000,
    },
    language: {
      type: String,
      default: "",
      maxLength: 24,
    },
    replyTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RoomMessage",
      default: null,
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

roomMessageSchema.index({ room: 1, createdAt: 1 });

const RoomMessage = mongoose.model("RoomMessage", roomMessageSchema);

export default RoomMessage;
