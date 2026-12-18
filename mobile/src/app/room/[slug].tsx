import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Avatar from "../../components/Avatar";
import CodeBlock from "../../components/CodeBlock";
import ConfirmDialog from "../../components/ConfirmDialog";
import EmptyState from "../../components/EmptyState";
import ScreenHeader from "../../components/ScreenHeader";
import TechIcon from "../../components/TechIcon";
import { getTopicMeta } from "../../constants/devora";
import { colors, radii } from "../../constants/theme";
import { useCurrentUser } from "../../../hooks/useCurrentUser";
import { useRoom, useRoomMessages } from "../../../hooks/useRooms";
import { formatRelativeTime } from "../../../utils/format";
import type { RoomMessage } from "../../../utils/types";

const CHAT_LANGUAGES = [
  "javascript",
  "typescript",
  "python",
  "html",
  "css",
  "sql",
  "bash",
  "json",
  "text",
];

export default function RoomChatScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const roomSlug = Array.isArray(slug) ? slug[0] : slug;
  const { currentUser } = useCurrentUser();
  const roomQuery = useRoom(roomSlug);
  const {
    messages,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    sendMessageAsync,
    isSending,
    deleteMessage,
  } = useRoomMessages(roomSlug);

  const [content, setContent] = useState("");
  const [codeMode, setCodeMode] = useState(false);
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("javascript");
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [replyTarget, setReplyTarget] = useState<RoomMessage | null>(null);

  const listRef = useRef<FlatList<RoomMessage>>(null);
  const lastMessageIdRef = useRef<string | null>(null);

  const room = roomQuery.data;
  const topicMeta = getTopicMeta(room?.topic);

  const lastMessage = messages[messages.length - 1];

  useEffect(() => {
    if (!lastMessage) return;
    if (lastMessageIdRef.current === lastMessage._id) return;

    lastMessageIdRef.current = lastMessage._id;
    const timer = setTimeout(() => {
      listRef.current?.scrollToEnd({ animated: true });
    }, 80);

    return () => clearTimeout(timer);
  }, [lastMessage]);

  const openProfile = (username: string) => {
    if (username === currentUser?.username) {
      router.push("/profile");
      return;
    }

    router.push(`/profile/${username}`);
  };

  const canSend = Boolean(content.trim() || (codeMode && code.trim())) && !isSending;

  const handleSend = async () => {
    if (!canSend) return;

    try {
      await sendMessageAsync({
        content: content.trim(),
        code: codeMode ? code.trim() : "",
        language: codeMode && code.trim() ? language : "",
        replyTo: replyTarget?._id,
      });
      setContent("");
      setCode("");
      setReplyTarget(null);
    } catch {
      // The hook already surfaces the error; keep the draft for retry.
    }
  };

  const renderMessage = ({ item }: { item: RoomMessage }) => {
    const isOwn = item.user._id === currentUser?._id;
    const replyPreview =
      item.replyTo && typeof item.replyTo === "object" ? item.replyTo : null;

    return (
      <View style={[styles.messageRow, isOwn && styles.messageRowOwn]}>
        <Avatar user={item.user} size={32} onPress={() => openProfile(item.user.username)} />
        <View style={styles.messageBody}>
          <View style={styles.messageHeader}>
            <Pressable
              onPress={() => openProfile(item.user.username)}
              accessibilityRole="button"
              style={styles.messageAuthor}
            >
              <Text style={styles.messageName} numberOfLines={1}>
                {item.user.firstName} {item.user.lastName}
              </Text>
              <Text style={styles.messageUsername} numberOfLines={1}>
                @{item.user.username}
              </Text>
            </Pressable>
            <Text style={styles.messageTime}>{formatRelativeTime(item.createdAt)}</Text>
            <Pressable
              onPress={() => setReplyTarget(item)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Balas pesan ${item.user.username}`}
              style={({ pressed }) => [styles.deleteMessageButton, pressed && styles.pressed]}
            >
              <Ionicons name="arrow-undo-outline" size={14} color={colors.textMuted} />
            </Pressable>
            {isOwn ? (
              <Pressable
                onPress={() => setDeleteTarget(item._id)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Hapus pesan"
                style={({ pressed }) => [styles.deleteMessageButton, pressed && styles.pressed]}
              >
                <Ionicons name="trash-outline" size={13} color={colors.textMuted} />
              </Pressable>
            ) : null}
          </View>

          {replyPreview ? (
            <View style={styles.quoteBox}>
              <Text style={styles.quoteName} numberOfLines={1}>
                @{replyPreview.user?.username ?? "pengguna"}
              </Text>
              <Text style={styles.quoteText} numberOfLines={2}>
                {replyPreview.content || replyPreview.code || "Pesan"}
              </Text>
            </View>
          ) : null}

          {item.content ? <Text style={styles.messageContent}>{item.content}</Text> : null}
          {item.code ? <CodeBlock code={item.code} language={item.language} /> : null}
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScreenHeader
        title={room?.name ?? "Room"}
        subtitle={
          room
            ? `${topicMeta.label} · ${room.messagesCount} pesan · Publik`
            : isLoading
              ? "Memuat..."
              : undefined
        }
      />

      {roomQuery.isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.text} />
        </View>
      ) : roomQuery.error || !room ? (
        <EmptyState
          icon="alert-circle-outline"
          title="Room tidak ditemukan"
          subtitle="Room mungkin sudah dihapus atau tautannya salah."
          actionLabel="Coba lagi"
          onAction={() => roomQuery.refetch()}
        />
      ) : (
        <>
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => item._id}
            renderItem={renderMessage}
            ListHeaderComponent={
              hasNextPage ? (
                <Pressable
                  onPress={() => fetchNextPage()}
                  disabled={isFetchingNextPage}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.olderButton, pressed && styles.pressed]}
                >
                  {isFetchingNextPage ? (
                    <ActivityIndicator size="small" color={colors.text} />
                  ) : (
                    <Text style={styles.olderButtonText}>Muat pesan sebelumnya</Text>
                  )}
                </Pressable>
              ) : undefined
            }
            ListEmptyComponent={
              isLoading ? (
                <View style={styles.centered}>
                  <ActivityIndicator color={colors.text} />
                </View>
              ) : (
                <EmptyState
                  icon="chatbubbles-outline"
                  title={`Belum ada pesan di ${room.name}`}
                  subtitle="Buka topik atau tempel potongan kode pertama buat room ini."
                />
              )
            }
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          />

          {replyTarget ? (
            <View style={styles.replyBar}>
              <View style={styles.replyBarCopy}>
                <Text style={styles.replyBarLabel} numberOfLines={1}>
                  Membalas @{replyTarget.user.username}
                </Text>
                <Text style={styles.replyBarText} numberOfLines={1}>
                  {replyTarget.content || replyTarget.code || "Pesan"}
                </Text>
              </View>
              <Pressable
                onPress={() => setReplyTarget(null)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Batalkan balasan"
                style={({ pressed }) => [styles.replyBarClose, pressed && styles.pressed]}
              >
                <Ionicons name="close" size={16} color={colors.textSecondary} />
              </Pressable>
            </View>
          ) : null}

          {codeMode ? (
            <View style={styles.codePanel}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.langRow}
              >
                {CHAT_LANGUAGES.map((item) => (
                  <Pressable
                    key={item}
                    onPress={() => setLanguage(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`Bahasa ${item}`}
                    accessibilityState={{ selected: language === item }}
                    style={[styles.langChip, language === item && styles.langChipActive]}
                  >
                    <TechIcon tech={item} size={12} />
                    <Text
                      style={[
                        styles.langChipText,
                        language === item && styles.langChipTextActive,
                      ]}
                    >
                      {item}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
              <TextInput
                value={code}
                onChangeText={setCode}
                placeholder="Tempel atau tulis kode di sini..."
                placeholderTextColor={colors.textMuted}
                style={styles.codeInput}
                multiline
                autoCapitalize="none"
                autoCorrect={false}
                textAlignVertical="top"
                maxLength={6000}
              />
            </View>
          ) : null}

          <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
            <Pressable
              onPress={() => setCodeMode((value) => !value)}
              accessibilityRole="button"
              accessibilityLabel={codeMode ? "Tutup editor kode" : "Bagikan kode"}
              style={({ pressed }) => [
                styles.codeToggle,
                codeMode && styles.codeToggleActive,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons
                name="code-slash"
                size={20}
                color={codeMode ? colors.onAccent : colors.textSecondary}
              />
            </Pressable>

            <TextInput
              value={content}
              onChangeText={setContent}
              placeholder={`Tulis pesan di ${room.name}...`}
              placeholderTextColor={colors.textSecondary}
              style={styles.input}
              multiline
              maxLength={2000}
            />

            <Pressable
              onPress={handleSend}
              disabled={!canSend}
              accessibilityRole="button"
              accessibilityLabel="Kirim pesan"
              style={({ pressed }) => [
                styles.sendButton,
                !canSend && styles.sendButtonDisabled,
                pressed && canSend && styles.pressed,
              ]}
            >
              {isSending ? (
                <ActivityIndicator size="small" color={colors.onAccent} />
              ) : (
                <Ionicons name="send" size={17} color={colors.onAccent} />
              )}
            </Pressable>
          </View>
        </>
      )}

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Hapus pesan?"
        message="Pesan ini akan dihapus dari room untuk semua orang."
        confirmLabel="Hapus"
        cancelLabel="Batal"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMessage(deleteTarget);
          setDeleteTarget(null);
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
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
  },
  listContent: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 16,
  },
  olderButton: {
    alignSelf: "center",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginBottom: 14,
  },
  olderButtonText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
  },
  messageRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
  },
  messageRowOwn: {
    // Own messages stay left-aligned like a chat feed but highlighted subtly.
  },
  messageBody: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  messageHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  messageAuthor: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minWidth: 0,
  },
  messageName: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "800",
    flexShrink: 1,
  },
  messageUsername: {
    color: colors.textSecondary,
    fontSize: 12,
    flexShrink: 1,
  },
  messageTime: {
    color: colors.textMuted,
    fontSize: 11,
  },
  deleteMessageButton: {
    padding: 2,
  },
  messageContent: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  quoteBox: {
    marginTop: 6,
    paddingLeft: 8,
    paddingVertical: 4,
    borderLeftWidth: 2,
    borderLeftColor: colors.border,
    backgroundColor: colors.blueSoft,
    borderRadius: 4,
  },
  quoteName: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: "700",
  },
  quoteText: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 1,
  },
  replyBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  replyBarCopy: {
    flex: 1,
    minWidth: 0,
  },
  replyBarLabel: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "700",
  },
  replyBarText: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 1,
  },
  replyBarClose: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  codePanel: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
    paddingTop: 8,
  },
  langRow: {
    gap: 6,
    paddingHorizontal: 14,
  },
  langChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  langChipActive: {
    borderColor: colors.blue,
    backgroundColor: colors.blueSoft,
  },
  langChipText: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: "700",
  },
  langChipTextActive: {
    color: colors.text,
  },
  codeInput: {
    marginHorizontal: 14,
    marginTop: 8,
    marginBottom: 8,
    minHeight: 82,
    maxHeight: 150,
    backgroundColor: colors.codeBg,
    borderWidth: 1,
    borderColor: colors.codeBorder,
    borderRadius: radii.md,
    color: colors.codeText,
    fontFamily: "monospace",
    fontSize: 13,
    lineHeight: 18,
    padding: 10,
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
  codeToggle: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  codeToggleActive: {
    borderColor: colors.blue,
    backgroundColor: colors.blue,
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
