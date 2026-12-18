import Notification from "../models/notification.model.js";

const REF_FIELDS = ["post", "comment", "thread", "threadReply", "room", "roomMessage"];

export const createNotification = async ({ from, to, type, ...refs }) => {
  if (!from || !to || from.toString() === to.toString()) return null;

  const filter = { from, to, type };

  for (const field of REF_FIELDS) {
    filter[field] = refs[field] ?? null;
  }

  return Notification.findOneAndUpdate(
    filter,
    {
      $setOnInsert: {
        read: false,
        ...(refs.roomSlug ? { roomSlug: refs.roomSlug } : {}),
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

export const removeNotification = async ({ from, to, type, ...refs }) => {
  const filter = { from, to, type };

  for (const field of REF_FIELDS) {
    filter[field] = refs[field] ?? null;
  }

  return Notification.deleteOne(filter);
};
