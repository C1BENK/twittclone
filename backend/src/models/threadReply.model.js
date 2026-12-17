import mongoose from "mongoose";

const threadReplySchema = new mongoose.Schema(
  {
    thread: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Thread",
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    body: {
      type: String,
      required: true,
      trim: true,
      minLength: 1,
      maxLength: 3000,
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

threadReplySchema.index({ thread: 1, createdAt: 1 });

const ThreadReply = mongoose.model("ThreadReply", threadReplySchema);

export default ThreadReply;
