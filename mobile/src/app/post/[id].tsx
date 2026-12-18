import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Avatar from "../../components/Avatar";
import CommentCard from "../../components/CommentCard";
import EmptyState from "../../components/EmptyState";
import PostCard from "../../components/PostCard";
import ScreenHeader from "../../components/ScreenHeader";
import { colors } from "../../constants/theme";
import { useComments } from "../../../hooks/useComment";
import { useCurrentUser } from "../../../hooks/useCurrentUser";
import { useDeletePost, usePost, usePostLike } from "../../../hooks/usePost";
import { formatCount, formatRelativeTime } from "../../../utils/format";

export default function PostDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const postId = Array.isArray(id) ? id[0] : id;
  const { currentUser } = useCurrentUser();
  const postQuery = usePost(postId);
  const likeMutation = usePostLike(postId);
  const deleteMutation = useDeletePost(() => router.back());
  const {
    comments,
    isLoading: commentsLoading,
    isRefetching,
    refetch,
    replyToPost,
    isReplying,
    toggleCommentLike,
    deleteComment,
  } = useComments(postId ?? "");
  const [reply, setReply] = useState("");

  const post = postQuery.data;

  const openProfile = (username: string) => {
    if (username === currentUser?.username) {
      router.push("/profile");
      return;
    }

    router.push(`/profile/${username}`);
  };

  const submitReply = () => {
    if (!reply.trim()) return;

    replyToPost(reply, () => setReply(""));
  };

  if (postQuery.isLoading) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Postingan" />
        <View style={styles.loading}>
          <ActivityIndicator color={colors.text} />
        </View>
      </View>
    );
  }

  if (postQuery.error || !post) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Postingan" />
        <EmptyState
          icon="alert-circle-outline"
          title="Postingan tidak tersedia"
          subtitle="Mungkin sudah dihapus atau akun penulisnya sekarang privat."
          actionLabel="Coba lagi"
          onAction={() => postQuery.refetch()}
        />
      </View>
    );
  }

  const canDeleteComment = (commentUserId: string) =>
    commentUserId === currentUser?._id || post.user._id === currentUser?._id;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScreenHeader title="Postingan" />

      <FlatList
        data={comments}
        keyExtractor={(item) => item._id}
        ListHeaderComponent={
          <View>
            <PostCard
              post={post}
              onAvatarPress={() => openProfile(post.user.username)}
              onLike={() => likeMutation.mutate()}
              onDelete={
                post.user._id === currentUser?._id ? () => deleteMutation.mutate(post._id) : undefined
              }
            />

            <View style={styles.statsRow}>
              <Text style={styles.stat}>
                <Text style={styles.statNumber}>{formatCount(post.likesCount)}</Text> suka
              </Text>
              <Text style={styles.stat}>
                <Text style={styles.statNumber}>{formatCount(post.commentsCount)}</Text> balasan
              </Text>
              <Text style={styles.timestamp}>{formatRelativeTime(post.createdAt)}</Text>
            </View>

            <View style={styles.repliesHeader}>
              <Text style={styles.repliesTitle}>Balasan</Text>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <CommentCard
            comment={item}
            onLike={() => toggleCommentLike(item._id)}
            onAvatarPress={() => openProfile(item.user.username)}
            onDelete={
              canDeleteComment(item.user._id) ? () => deleteComment(item._id) : undefined
            }
          />
        )}
        ListEmptyComponent={
          commentsLoading ? (
            <View style={styles.loading}>
              <ActivityIndicator color={colors.text} />
            </View>
          ) : (
            <EmptyState
              icon="chatbubble-outline"
              title="Belum ada balasan"
              subtitle="Balas duluan kalau kamu punya jawaban atau pengalaman yang mirip."
            />
          )
        }
        refreshing={isRefetching}
        onRefresh={() => {
          refetch();
        }}
        contentContainerStyle={{ paddingBottom: 12 }}
        keyboardShouldPersistTaps="handled"
      />

      <View style={[styles.replyBar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        <Avatar user={currentUser} size={32} />
        <TextInput
          value={reply}
          onChangeText={setReply}
          placeholder="Tulis balasan"
          placeholderTextColor={colors.textSecondary}
          style={styles.replyInput}
          multiline
          maxLength={280}
          accessibilityLabel="Balasan untuk postingan ini"
        />
        <Pressable
          onPress={submitReply}
          disabled={!reply.trim() || isReplying}
          accessibilityRole="button"
          accessibilityLabel="Kirim balasan"
          style={({ pressed }) => [
            styles.replyButton,
            (!reply.trim() || isReplying) && styles.replyButtonDisabled,
            pressed && styles.pressed,
          ]}
        >
          {isReplying ? (
            <ActivityIndicator size="small" color={colors.onAccent} />
          ) : (
            <Text style={styles.replyButtonText}>Balas</Text>
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loading: {
    paddingVertical: 40,
    alignItems: "center",
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  stat: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  statNumber: {
    color: colors.text,
    fontWeight: "700",
  },
  timestamp: {
    color: colors.textSecondary,
    fontSize: 14,
    marginLeft: "auto",
  },
  repliesHeader: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  repliesTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "800",
  },
  replyBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingHorizontal: 16,
    paddingTop: 10,
    backgroundColor: colors.background,
  },
  replyInput: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    maxHeight: 100,
    paddingTop: 8,
    paddingBottom: 8,
  },
  replyButton: {
    backgroundColor: colors.blue,
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  replyButtonDisabled: {
    opacity: 0.5,
  },
  replyButtonText: {
    color: colors.onAccent,
    fontWeight: "700",
    fontSize: 14,
  },
  pressed: {
    opacity: 0.8,
  },
});
