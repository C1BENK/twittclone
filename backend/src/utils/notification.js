import Notification from "../models/notification.model.js";

export const createNotification = async ({ from, to, type, post = null, comment = null }) => {
  if (!from || !to || from.toString() === to.toString()) return null;

  return Notification.findOneAndUpdate(
    { from, to, type, post, comment },
    { $setOnInsert: { read: false } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

export const removeNotification = async ({ from, to, type, post = null, comment = null }) =>
  Notification.deleteOne({ from, to, type, post, comment });
