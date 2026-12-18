import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import Avatar from "./Avatar";
import { colors, radii } from "../constants/theme";
import { formatRelativeTime, getDisplayName } from "../../utils/format";
import type { Notification, NotificationType } from "../../utils/types";

type NotificationItemProps = {
  notification: Notification;
  onPress?: () => void;
  onDelete: () => void;
  onAcceptRequest?: () => void;
  onDeclineRequest?: () => void;
};

type NotificationMeta = {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  action: string;
};

const notificationMeta: Record<NotificationType, NotificationMeta> = {
  like: { icon: "heart", color: colors.like, action: "menyukai postinganmu" },
  comment: { icon: "chatbubble", color: colors.text, action: "membalas postinganmu" },
  follow: { icon: "person-add", color: colors.repost, action: "mulai mengikuti kamu" },
  follow_request: {
    icon: "person-add",
    color: colors.warning,
    action: "minta izin mengikuti kamu",
  },
  thread_reply: {
    icon: "chatbubble-ellipses",
    color: colors.repost,
    action: "membalas diskusimu",
  },
  room_reply: {
    icon: "chatbubbles",
    color: colors.repost,
    action: "membalas pesanmu di room",
  },
};

const NotificationItem = ({
  notification,
  onPress,
  onDelete,
  onAcceptRequest,
  onDeclineRequest,
}: NotificationItemProps) => {
  const meta = notificationMeta[notification.type] ?? notificationMeta.follow;
  const isReplyLike = notification.type === "like" && Boolean(notification.comment);
  const action = isReplyLike ? "menyukai balasanmu" : meta.action;

  const isFollowRequest =
    notification.type === "follow_request" && Boolean(onAcceptRequest && onDeclineRequest);

  const previewText =
    notification.threadReply?.body ||
    notification.roomMessage?.content ||
    notification.roomMessage?.code ||
    notification.comment?.content ||
    notification.thread?.title ||
    notification.post?.content ||
    "";

  return (
    <View style={[styles.outer, !notification.read && styles.unread]}>
      <View style={styles.row}>
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={`Buka notifikasi dari ${notification.from.username}`}
          style={({ pressed }) => [styles.main, pressed && styles.pressed]}
        >
          <View style={styles.iconColumn}>
            <Ionicons name={meta.icon} size={18} color={meta.color} />
          </View>

          <Avatar user={notification.from} size={32} />

          <View style={styles.body}>
            <Text style={styles.text}>
              <Text style={styles.name}>{getDisplayName(notification.from)}</Text>
              <Text style={styles.username}> @{notification.from.username}</Text>
              <Text style={styles.action}> {action}</Text>
            </Text>

            {notification.thread?.title ? (
              <Text style={styles.context} numberOfLines={1}>
                {notification.thread.title}
              </Text>
            ) : null}

            {notification.room?.name ? (
              <Text style={styles.context} numberOfLines={1}>
                Room {notification.room.name}
              </Text>
            ) : null}

            {previewText ? (
              <Text style={styles.preview} numberOfLines={2}>
                {previewText}
              </Text>
            ) : null}

            <Text style={styles.time}>{formatRelativeTime(notification.createdAt)}</Text>
          </View>
        </Pressable>

        <Pressable
          onPress={onDelete}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Hapus notifikasi"
          style={({ pressed }) => [styles.delete, pressed && styles.deletePressed]}
        >
          <Ionicons name="close" size={16} color={colors.textMuted} />
        </Pressable>
      </View>

      {isFollowRequest ? (
        <View style={styles.requestActions}>
          <Pressable
            onPress={onDeclineRequest}
            accessibilityRole="button"
            accessibilityLabel="Tolak permintaan mengikuti"
            style={({ pressed }) => [styles.declineButton, pressed && styles.pressed]}
          >
            <Text style={styles.declineText}>Tolak</Text>
          </Pressable>
          <Pressable
            onPress={onAcceptRequest}
            accessibilityRole="button"
            accessibilityLabel="Terima permintaan mengikuti"
            style={({ pressed }) => [styles.acceptButton, pressed && styles.pressed]}
          >
            <Text style={styles.acceptText}>Terima</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  outer: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  unread: {
    backgroundColor: colors.blueSoft,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  main: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    minWidth: 0,
  },
  pressed: {
    opacity: 0.75,
  },
  iconColumn: {
    width: 20,
    paddingTop: 6,
    alignItems: "center",
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  text: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 19,
  },
  name: {
    fontWeight: "700",
  },
  username: {
    color: colors.textMuted,
    fontSize: 13,
  },
  action: {
    color: colors.textSecondary,
  },
  context: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "600",
    marginTop: 3,
  },
  preview: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
  },
  time: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
  delete: {
    width: 26,
    height: 26,
    borderRadius: radii.sm,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  deletePressed: {
    backgroundColor: colors.surfaceElevated,
  },
  requestActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  declineButton: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  declineText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "600",
  },
  acceptButton: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: radii.sm,
    backgroundColor: colors.blue,
    alignItems: "center",
    justifyContent: "center",
  },
  acceptText: {
    color: colors.onAccent,
    fontSize: 13,
    fontWeight: "700",
  },
});

export default NotificationItem;
