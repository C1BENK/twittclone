import { Ionicons } from "@expo/vector-icons";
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
import ConfirmDialog from "../../components/ConfirmDialog";
import EmptyState from "../../components/EmptyState";
import ScreenHeader from "../../components/ScreenHeader";
import TechIcon from "../../components/TechIcon";
import { getTopicMeta } from "../../constants/devora";
import { colors, radii } from "../../constants/theme";
import { useCurrentUser } from "../../../hooks/useCurrentUser";
import { useThread, useThreadActions, useThreadReplies } from "../../../hooks/useForum";
import { formatCount, formatRelativeTime } from "../../../utils/format";
import type { ThreadReply } from "../../../utils/types";

export default function ThreadDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const threadId = Array.isArray(id) ? id[0] : id;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { currentUser } = useCurrentUser();
  const threadQuery = useThread(threadId);
  const threadActions = useThreadActions(threadId);
  const {
    replies,
    isLoading: repliesLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    createReplyAsync,
    isReplying,
    deleteReply,
  } = useThreadReplies(threadId);

  const [replyText, setReplyText] = useState("");
  const [confirmDeleteThread, setConfirmDeleteThread] = useState(false);
  const [replyToDelete, setReplyToDelete] = useState<string | null>(null);

  const thread = threadQuery.data;
  const topicMeta = getTopicMeta(thread?.category);
  const isThreadAuthor = Boolean(thread && thread.user._id === currentUser?._id);

  const openProfile = (username: string) => {
    if (username === currentUser?.username) {
      router.push("/profile");
      return;
    }
    router.push(`/profile/${username}`);
  };

  const handleReply = async () => {
    const body = replyText.trim();
    if (!body || isReplying) return;

    try {
      await createReplyAsync(body);
      setReplyText("");
    } catch {
      // The hook already surfaces the error; keep the draft for retry.
    }
  };

  const renderReply = ({ item }: { item: ThreadReply }) => {
    const canDelete = item.user._id === currentUser?._id || isThreadAuthor;

    return (
      <View style={styles.replyRow}>
        <Avatar user={item.user} size={32} onPress={() => openProfile(item.user.username)} />
        <View style={styles.replyBodyWrap}>
          <View style={styles.replyHeader}>
            <Pressable
              onPress={() => openProfile(item.user.username)}
              accessibilityRole="button"
              style={styles.replyAuthor}
            >
              <Text style={styles.replyName} numberOfLines={1}>
                {item.user.firstName} {item.user.lastName}
              </Text>
              <Text style={styles.replyUsername} numberOfLines={1}>
                @{item.user.username}
              </Text>
            </Pressable>
            <Text style={styles.replyTime}>{formatRelativeTime(item.createdAt)}</Text>
            {canDelete ? (
              <Pressable
                onPress={() => setReplyToDelete(item._id)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Hapus balasan"
                style={({ pressed }) => [styles.replyDelete, pressed && styles.pressed]}
              >
                <Ionicons name="trash-outline" size={13} color={colors.textMuted} />
              </Pressable>
            ) : null}
          </View>
          <Text style={styles.replyText}>{item.body}</Text>
        </View>
      </View>
    );
  };

  if (threadQuery.isLoading) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Diskusi" />
        <View style={styles.centered}>
          <ActivityIndicator color={colors.text} />
        </View>
      </View>
    );
  }

  if (threadQuery.error || !thread) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Diskusi" />
        <EmptyState
          icon="alert-circle-outline"
          title="Diskusi tidak tersedia"
          subtitle="Mungkin sudah dihapus oleh penulisnya atau tautannya salah."
          actionLabel="Coba lagi"
          onAction={() => threadQuery.refetch()}
        />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScreenHeader
        title="Diskusi"
        subtitle={`${formatCount(thread.viewsCount)} dilihat · ${thread.repliesCount} balasan`}
      />

      <FlatList
        data={replies}
        keyExtractor={(item) => item._id}
        renderItem={renderReply}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.mainCard}>
            <View style={styles.pillsRow}>
              <View
                style={[
                  styles.categoryPill,
                  { backgroundColor: `${topicMeta.color}1a`, borderColor: `${topicMeta.color}40` },
                ]}
              >
                <TechIcon tech={topicMeta.tech} size={13} color={topicMeta.color} />
                <Text style={[styles.categoryText, { color: topicMeta.color }]}>
                  {topicMeta.label}
                </Text>
              </View>
              {thread.isSolved ? (
                <View style={styles.solvedPill}>
                  <Ionicons name="checkmark-circle" size={13} color={colors.repost} />
                  <Text style={styles.solvedText}>Terjawab</Text>
                </View>
              ) : (
                <View style={styles.openPill}>
                  <Ionicons name="bulb-outline" size={13} color={colors.warning} />
                  <Text style={styles.openText}>Butuh jawaban</Text>
                </View>
              )}
              <Text style={styles.threadTime}>{formatRelativeTime(thread.createdAt)}</Text>
            </View>

            <Text style={styles.threadTitle}>{thread.title}</Text>

            <Pressable
              onPress={() => openProfile(thread.user.username)}
              accessibilityRole="button"
              style={styles.authorRow}
            >
              <Avatar user={thread.user} size={38} onPress={() => openProfile(thread.user.username)} />
              <View style={styles.authorInfo}>
                <Text style={styles.authorName}>
                  {thread.user.firstName} {thread.user.lastName}
                </Text>
                <Text style={styles.authorMeta}>
                  @{thread.user.username}
                  {thread.user.headline ? ` · ${thread.user.headline}` : ""}
                </Text>
              </View>
            </Pressable>

            <Text style={styles.threadBody}>{thread.body}</Text>

            {thread.tags.length > 0 ? (
              <View style={styles.tagsRow}>
                {thread.tags.map((tag) => (
                  <View key={tag} style={styles.tagChip}>
                    <Text style={styles.tagText}>#{tag}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            <View style={styles.statsRow}>
              <Pressable
                onPress={threadActions.toggleLike}
                accessibilityRole="button"
                accessibilityLabel={thread.isLiked ? "Batal suka diskusi" : "Suka diskusi"}
                style={({ pressed }) => [styles.likeButton, pressed && styles.pressed]}
              >
                <Ionicons
                  name={thread.isLiked ? "heart" : "heart-outline"}
                  size={18}
                  color={thread.isLiked ? colors.like : colors.textSecondary}
                />
                <Text style={[styles.statText, thread.isLiked && { color: colors.like }]}>
                  {formatCount(thread.likesCount)}
                </Text>
              </Pressable>
              <View style={styles.statItem}>
                <Ionicons name="eye-outline" size={17} color={colors.textSecondary} />
                <Text style={styles.statText}>{formatCount(thread.viewsCount)}</Text>
              </View>
            </View>

            {isThreadAuthor ? (
              <View style={styles.ownerRow}>
                {isThreadAuthor ? (
                  <Pressable
                    onPress={() => threadActions.toggleSolved()}
                    disabled={threadActions.isTogglingSolved}
                    accessibilityRole="button"
                    accessibilityLabel={
                      thread.isSolved ? "Tandai belum terjawab" : "Tandai terjawab"
                    }
                    style={({ pressed }) => [
                      styles.ownerButton,
                      thread.isSolved && styles.ownerButtonSolved,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Ionicons
                      name={thread.isSolved ? "refresh-outline" : "checkmark-done"}
                      size={16}
                      color={thread.isSolved ? colors.textSecondary : colors.repost}
                    />
                    <Text
                      style={[
                        styles.ownerButtonText,
                        thread.isSolved && { color: colors.textSecondary },
                      ]}
                    >
                      {thread.isSolved ? "Batalkan terjawab" : "Tandai terjawab"}
                    </Text>
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={() => setConfirmDeleteThread(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Hapus diskusi"
                  style={({ pressed }) => [styles.ownerButton, styles.ownerButtonDanger, pressed && styles.pressed]}
                >
                  <Ionicons name="trash-outline" size={16} color={colors.danger} />
                  <Text style={[styles.ownerButtonText, { color: colors.danger }]}>Hapus</Text>
                </Pressable>
              </View>
            ) : null}

            <View style={styles.repliesHeader}>
              <Text style={styles.repliesTitle}>Balasan ({thread.repliesCount})</Text>
              <View style={styles.repliesLine} />
            </View>
          </View>
        }
        ListEmptyComponent={
          repliesLoading ? (
            <View style={styles.centered}>
              <ActivityIndicator color={colors.text} />
            </View>
          ) : (
            <View style={styles.noReplies}>
              <Ionicons name="chatbubble-ellipses-outline" size={22} color={colors.textMuted} />
              <Text style={styles.noRepliesText}>Belum ada balasan. Bantu jawab yuk!</Text>
            </View>
          )
        }
        ListFooterComponent={
          hasNextPage ? (
            <Pressable
              onPress={() => fetchNextPage()}
              disabled={isFetchingNextPage}
              accessibilityRole="button"
              style={({ pressed }) => [styles.moreButton, pressed && styles.pressed]}
            >
              {isFetchingNextPage ? (
                <ActivityIndicator size="small" color={colors.textSecondary} />
              ) : (
                <Text style={styles.moreButtonText}>Muat balasan lainnya</Text>
              )}
            </Pressable>
          ) : undefined
        }
        contentContainerStyle={styles.listContent}
        onEndReached={() => {
          if (hasNextPage) fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
      />

      <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <TextInput
          value={replyText}
          onChangeText={setReplyText}
          placeholder="Tulis balasan..."
          placeholderTextColor={colors.textSecondary}
          style={styles.input}
          multiline
          maxLength={3000}
        />
        <Pressable
          onPress={handleReply}
          disabled={!replyText.trim() || isReplying}
          accessibilityRole="button"
          accessibilityLabel="Kirim balasan"
          style={({ pressed }) => [
            styles.sendButton,
            (!replyText.trim() || isReplying) && styles.sendButtonDisabled,
            pressed && styles.pressed,
          ]}
        >
          {isReplying ? (
            <ActivityIndicator size="small" color={colors.onAccent} />
          ) : (
            <Ionicons name="send" size={17} color={colors.onAccent} />
          )}
        </Pressable>
      </View>

      <ConfirmDialog
        visible={confirmDeleteThread}
        title="Hapus diskusi?"
        message="Diskusi beserta semua balasannya akan dihapus permanen."
        confirmLabel="Hapus"
        cancelLabel="Batal"
        destructive
        onCancel={() => setConfirmDeleteThread(false)}
        onConfirm={async () => {
          setConfirmDeleteThread(false);
          try {
            await threadActions.deleteThread();
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace("/forum");
            }
          } catch {
            // The hook shows the error.
          }
        }}
      />

      <ConfirmDialog
        visible={Boolean(replyToDelete)}
        title="Hapus balasan?"
        message="Balasan ini akan dihapus dari diskusi."
        confirmLabel="Hapus"
        cancelLabel="Batal"
        destructive
        onCancel={() => setReplyToDelete(null)}
        onConfirm={() => {
          if (replyToDelete) deleteReply(replyToDelete);
          setReplyToDelete(null);
        }}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    paddingVertical: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: {
    paddingBottom: 24,
  },
  mainCard: {
    margin: 14,
    padding: 16,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pillsRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  categoryPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: "800",
  },
  solvedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(63,185,80,0.12)",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  solvedText: {
    color: colors.repost,
    fontSize: 11,
    fontWeight: "800",
  },
  openPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(210,153,34,0.12)",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  openText: {
    color: colors.warning,
    fontSize: 11,
    fontWeight: "800",
  },
  threadTime: {
    color: colors.textSecondary,
    fontSize: 12,
    marginLeft: "auto",
  },
  threadTitle: {
    color: colors.text,
    fontSize: 21,
    fontWeight: "800",
    lineHeight: 28,
    marginTop: 12,
  },
  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 14,
  },
  authorInfo: {
    flex: 1,
    minWidth: 0,
  },
  authorName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
  },
  authorMeta: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 1,
  },
  threadBody: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 23,
    marginTop: 14,
  },
  tagsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  tagChip: {
    backgroundColor: colors.blueSoft,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tagText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "700",
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  likeButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: "700",
  },
  ownerRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  ownerButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: colors.surfaceElevated,
  },
  ownerButtonSolved: {
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  ownerButtonDanger: {
    borderColor: "rgba(248,81,73,0.35)",
  },
  ownerButtonText: {
    color: colors.repost,
    fontSize: 13,
    fontWeight: "700",
  },
  repliesHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 18,
  },
  repliesTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "800",
  },
  repliesLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  replyRow: {
    flexDirection: "row",
    gap: 10,
    marginHorizontal: 14,
    marginBottom: 10,
    padding: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.surface,
  },
  replyBodyWrap: {
    flex: 1,
    minWidth: 0,
  },
  replyHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  replyAuthor: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minWidth: 0,
  },
  replyName: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "800",
    flexShrink: 1,
  },
  replyUsername: {
    color: colors.textSecondary,
    fontSize: 12,
    flexShrink: 1,
  },
  replyTime: {
    color: colors.textMuted,
    fontSize: 11,
  },
  replyDelete: {
    padding: 2,
  },
  replyText: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 5,
  },
  noReplies: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 28,
    paddingHorizontal: 24,
  },
  noRepliesText: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  moreButton: {
    alignSelf: "center",
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  moreButtonText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "700",
  },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
    paddingHorizontal: 12,
    paddingTop: 10,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 120,
    backgroundColor: colors.surfaceElevated,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingTop: 9,
    paddingBottom: 9,
    color: colors.text,
    fontSize: 14,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.blue,
    alignItems: "center",
    justifyContent: "center",
  },
  sendButtonDisabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.75,
  },
});
