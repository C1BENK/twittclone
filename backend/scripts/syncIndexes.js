import { connectDB, disconnectDB } from "../src/config/db.js";
import Comment from "../src/models/comment.model.js";
import Notification from "../src/models/notification.model.js";
import Post from "../src/models/post.model.js";
import User from "../src/models/user.model.js";

const syncIndexes = async () => {
  await connectDB();

  const models = [User, Post, Comment, Notification];

  for (const model of models) {
    const dropped = await model.syncIndexes();
    console.log(`${model.modelName}: synced${dropped.length ? ` (dropped ${dropped.join(", ")})` : ""}`);
  }

  await disconnectDB();
};

syncIndexes().catch(async (error) => {
  console.error("Failed to sync indexes:", error);
  await disconnectDB();
  process.exit(1);
});
