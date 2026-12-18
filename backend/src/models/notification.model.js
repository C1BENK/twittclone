import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    from: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    to: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: ["like", "comment", "follow", "follow_request", "thread_reply", "room_reply"],
      required: true,
    },
    post: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",
      default: null,
    },
    comment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Comment",
      default: null,
    },
    thread: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Thread",
      default: null,
    },
    threadReply: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ThreadReply",
      default: null,
    },
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
      default: null,
    },
    roomMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RoomMessage",
      default: null,
    },
    roomSlug: {
      type: String,
      default: "",
    },
    read: {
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

notificationSchema.index({ to: 1, createdAt: -1 });
notificationSchema.index({ to: 1, read: 1 });
// Non-unique so reply notifications can repeat between the same two people.
notificationSchema.index(
  {
    from: 1,
    to: 1,
    type: 1,
    post: 1,
    comment: 1,
    thread: 1,
    threadReply: 1,
    roomMessage: 1,
  },
  { name: "notification_dedupe" }
);

const Notification = mongoose.model("Notification", notificationSchema);

export default Notification;
