import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Pressable, Share, StyleSheet, Text, View } from "react-native";

import Avatar from "./Avatar";
import ConfirmDialog from "./ConfirmDialog";
import ActionButton from "./ActionButton";
import VerifiedBadge from "./VerifiedBadge";
import { colors } from "../constants/theme";
import { formatRelativeTime, getDisplayName } from "../../utils/format";
import type { Post } from "../../utils/types";

type PostCardProps = {
  post: Post;
  onPress?: () => void;
  onAvatarPress?: () => void;
  onLike: () => void;
  onReply?: () => void;
  onDelete?: () => void;
};

const PostCard = ({
  post,
  onPress,
  onAvatarPress,
  onLike,
  onReply,
  onDelete,
}: PostCardProps) => {
  const handleShare = async () => {
    try {
      await Share.share({
        message: post.content
          ? `${post.content}\n\nDari ${getDisplayName(post.user)} (@${post.user.username}) di Devora`
          : `Lihat postingan @${post.user.username} di Devora`,
      });
    } catch {
      // The share sheet was dismissed.
    }
  };

  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const openMenu = () => {
    if (!onDelete) return;
    setIsMenuOpen(true);
  };

  return (
    <View style={styles.card}>
      <View style={styles.avatarColumn}>
        <Avatar user={post.user} size={40} onPress={onAvatarPress} />
      </View>

      <View style={styles.body}>
        {/* Header controls are siblings of the content pressable, never
            children of it: Pressable-in-Pressable is an invalid nested
            <button> on react-native-web. */}
        <View style={styles.header}>
          <Pressable onPress={onAvatarPress} style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {getDisplayName(post.user)}
            </Text>
            {post.user.verified ? <VerifiedBadge /> : null}
            <Text style={styles.meta} numberOfLines={1}>
              @{post.user.username} · {formatRelativeTime(post.createdAt)}
            </Text>
          </Pressable>

          {onDelete ? (
            <Pressable
              onPress={openMenu}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Opsi postingan"
              style={({ pressed }) => [styles.more, pressed && styles.morePressed]}
            >
              <Ionicons name="ellipsis-horizontal" size={18} color={colors.textSecondary} />
            </Pressable>
          ) : (
            <View style={styles.moreSpacer} />
          )}
        </View>

        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel="Buka postingan"
        >
          {post.content ? <Text style={styles.content}>{post.content}</Text> : null}

          {post.image ? (
            <Image
              source={{ uri: post.image }}
              style={styles.image}
              contentFit="cover"
              transition={150}
            />
          ) : null}
        </Pressable>

        <View style={styles.actions}>
          <ActionButton
            icon="chatbubble-outline"
            label="Balas"
            count={post.commentsCount}
            onPress={onReply}
          />
          <ActionButton
            icon={post.isLiked ? "heart" : "heart-outline"}
            label={post.isLiked ? "Batal suka" : "Suka"}
            color={post.isLiked ? colors.like : colors.textSecondary}
            count={post.likesCount}
            onPress={onLike}
          />
          <ActionButton icon="share-outline" label="Bagikan postingan" onPress={handleShare} />
        </View>
      </View>

      <ConfirmDialog
        visible={isMenuOpen}
        title="Hapus postingan?"
        message="Postingan ini akan dihapus permanen."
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
    paddingTop: 12,
    paddingBottom: 6,
    backgroundColor: colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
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
    minHeight: 20,
  },
  nameRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    minWidth: 0,
  },
  name: {
    color: colors.text,
    fontWeight: "700",
    fontSize: 15,
    flexShrink: 1,
  },
  meta: {
    color: colors.textSecondary,
    fontSize: 15,
    flexShrink: 1,
  },
  more: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -4,
    marginRight: -4,
  },
  morePressed: {
    backgroundColor: colors.blueSoft,
  },
  moreSpacer: {
    width: 4,
  },
  content: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 20,
    marginTop: 2,
  },
  image: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: 10,
    marginTop: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surfaceElevated,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 44,
    marginTop: 10,
    marginLeft: -8,
  },
});

export default PostCard;
