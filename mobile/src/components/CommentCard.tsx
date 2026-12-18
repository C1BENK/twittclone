import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import Avatar from "./Avatar";
import ConfirmDialog from "./ConfirmDialog";
import ActionButton from "./ActionButton";
import VerifiedBadge from "./VerifiedBadge";
import { colors } from "../constants/theme";
import { formatRelativeTime, getDisplayName } from "../../utils/format";
import type { Comment } from "../../utils/types";

type CommentCardProps = {
  comment: Comment;
  onLike: () => void;
  onAvatarPress?: () => void;
  onDelete?: () => void;
};

const CommentCard = ({
  comment,
  onLike,
  onAvatarPress,
  onDelete,
}: CommentCardProps) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const openMenu = () => {
    if (!onDelete) return;
    setIsMenuOpen(true);
  };

  return (
    <View style={styles.card}>
      <View style={styles.avatarColumn}>
        <Avatar user={comment.user} size={36} onPress={onAvatarPress} />
      </View>

      <View style={styles.body}>
        <View style={styles.header}>
          <Text style={styles.name} numberOfLines={1}>
            {getDisplayName(comment.user)}
          </Text>
          {comment.user.verified ? <VerifiedBadge size={14} /> : null}
          <Text style={styles.meta} numberOfLines={1}>
            @{comment.user.username} · {formatRelativeTime(comment.createdAt)}
          </Text>
          {onDelete ? (
            <Pressable
              onPress={openMenu}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Opsi balasan"
              style={styles.more}
            >
              <Ionicons name="ellipsis-horizontal" size={16} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        <Text style={styles.content}>{comment.content}</Text>

        <View style={styles.actions}>
          <ActionButton
            icon={comment.isLiked ? "heart" : "heart-outline"}
            label={comment.isLiked ? "Batal suka balasan" : "Suka balasan"}
            color={comment.isLiked ? colors.like : colors.textSecondary}
            count={comment.likesCount}
            onPress={onLike}
          />
        </View>
      </View>

      <ConfirmDialog
        visible={isMenuOpen}
        title="Hapus balasan?"
        message="Balasan ini akan dihapus permanen."
        confirmLabel="Hapus"
        cancelLabel="Batal"
        destructive
        onCancel={() => setIsMenuOpen(false)}
        onConfirm={() => {
          setIsMenuOpen(false);
          onDelete?.();
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  avatarColumn: {
    marginRight: 12,
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  name: {
    color: colors.text,
    fontWeight: "700",
    fontSize: 14,
    flexShrink: 1,
  },
  meta: {
    color: colors.textSecondary,
    fontSize: 14,
    flexShrink: 1,
  },
  more: {
    marginLeft: "auto",
  },
  content: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 20,
    marginTop: 3,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    marginLeft: -8,
  },
});

export default CommentCard;
