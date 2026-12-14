import mongoose from "mongoose";

import { ENV } from "./env.js";

mongoose.set("strictQuery", true);

let connectionPromise = null;
let listenersRegistered = false;

// Connects once and caches the in-flight/ready connection. This matters on
// serverless (Vercel): the same warm instance must reuse one connection
// across requests instead of reconnecting every time. Locally `npm start`
// calls this once at boot, exactly as before. Failures are thrown to the
// caller (local startup exits via its catch; serverless returns 500).
export const connectDB = () => {
  if (mongoose.connection.readyState === 1) {
    return Promise.resolve(mongoose.connection);
  }

  if (!listenersRegistered) {
    listenersRegistered = true;

    mongoose.connection.on("error", (error) => {
      console.error("MongoDB connection error:", error.message);
    });

    mongoose.connection.on("disconnected", () => {
      connectionPromise = null;
      console.warn("MongoDB disconnected");
    });
  }

  connectionPromise ??= mongoose
    .connect(ENV.MONGO_URI, {
      autoIndex: ENV.NODE_ENV !== "production",
      maxPoolSize: 10,
      minPoolSize: 1,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    })
    .then((connection) => {
      console.log(
        `MongoDB connected: ${connection.connection.host}/${connection.connection.name}`
      );
      return connection.connection;
    })
    .catch((error) => {
      connectionPromise = null;
      console.error("MongoDB connection error:", error.message);
      throw error;
    });

  return connectionPromise;
};

export const disconnectDB = async () => {
  connectionPromise = null;
  await mongoose.connection.close();
  console.log("MongoDB connection closed");
};
