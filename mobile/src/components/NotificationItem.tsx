import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import Avatar from "./Avatar";
import { colors } from "../constants/theme";
import { formatRelativeTime, getDisplayName } from "../../utils/format";
import type { Notification } from "../../utils/types";

type NotificationItemProps = {
  notification: Notification;
  onPress?: () => void;
  onDelete: () => void;
};

const notificationMeta = {
  like: { icon: "heart" as const, color: colors.like, action: "liked your post" },
  comment: { icon: "chatbubble" as const, color: colors.blue, action: "replied to your post" },
  follow: { icon: "person-add" as const, color: colors.blue, action: "followed you" },
};

const NotificationItem = ({
  notification,
  onPress,
  onDelete,
}: NotificationItemProps) => {
  const meta = notificationMeta[notification.type];
  const isReplyLike = notification.type === "like" && Boolean(notification.comment);
  const action = isReplyLike ? "liked your reply" : meta.action;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.row,
        !notification.read && styles.unread,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.iconColumn}>
        <Ionicons name={meta.icon} size={20} color={meta.color} />
      </View>

      <Avatar user={notification.from} size={32} />

      <View style={styles.body}>
        <Text style={styles.text}>
          <Text style={styles.name}>{getDisplayName(notification.from)}</Text>
          {notification.from.verified ? (
            <Ionicons name="checkmark-circle" size={14} color={colors.blue} />
          ) : null}
          <Text style={styles.action}> {action}</Text>
        </Text>

        {notification.comment ? (
          <Text style={styles.preview} numberOfLines={2}>
            {notification.comment.content}
          </Text>
        ) : notification.post?.content ? (
          <Text style={styles.preview} numberOfLines={1}>
            {notification.post.content}
          </Text>
        ) : null}

        <Text style={styles.time}>{formatRelativeTime(notification.createdAt)}</Text>
      </View>

      <Pressable
        onPress={onDelete}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Delete notification"
        style={({ pressed }) => [styles.delete, pressed && styles.deletePressed]}
      >
        <Ionicons name="close" size={16} color={colors.textSecondary} />
      </Pressable>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  unread: {
    backgroundColor: colors.blueSoft,
  },
  pressed: {
    backgroundColor: colors.surfaceElevated,
  },
  iconColumn: {
    width: 22,
    paddingTop: 6,
    alignItems: "center",
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  text: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 20,
  },
  name: {
    fontWeight: "700",
  },
  action: {
    color: colors.text,
  },
  preview: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 18,
    marginTop: 2,
  },
  time: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  delete: {
    width: 26,
    height: 26,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  deletePressed: {
    backgroundColor: colors.surfaceElevated,
  },
});

export default NotificationItem;
