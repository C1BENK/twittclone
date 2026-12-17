import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Avatar from "../../components/Avatar";
import CodeBlock from "../../components/CodeBlock";
import EmptyState from "../../components/EmptyState";
import { getTopicMeta, snippetLanguageColor } from "../../constants/devora";
import { colors, radii } from "../../constants/theme";
import { useRooms } from "../../../hooks/useRooms";
import { useSnippets } from "../../../hooks/useSnippets";
import { useCurrentUser } from "../../../hooks/useCurrentUser";
import { formatCount, formatRelativeTime } from "../../../utils/format";
import type { Room, Snippet } from "../../../utils/types";

type Segment = "rooms" | "snippets";

const SNIPPET_FILTERS = ["all", "javascript", "typescript", "python", "html", "css", "sql", "bash"];

export default function RoomsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { currentUser } = useCurrentUser();
  const [segment, setSegment] = useState<Segment>("rooms");
  const [language, setLanguage] = useState("all");
  const roomsState = useRooms();
  const snippetsState = useSnippets(language);

  const renderRoom = ({ item }: { item: Room }) => {
    const meta = getTopicMeta(item.topic);

    return (
      <Pressable
        onPress={() => router.push(`/room/${item.slug}`)}
        accessibilityRole="button"
        accessibilityLabel={`Open room ${item.name}`}
        style={({ pressed }) => [styles.roomCard, pressed && styles.pressed]}
      >
        <View style={[styles.roomIcon, { backgroundColor: `${meta.color}22`, borderColor: `${meta.color}55` }]}>
          <Ionicons name={meta.icon} size={22} color={meta.color} />
        </View>
        <View style={styles.roomBody}>
          <View style={styles.roomTitleRow}>
            <Text style={styles.roomName} numberOfLines={1}>
              {item.name}
            </Text>
            <View style={[styles.topicPill, { borderColor: `${meta.color}66` }]}>
              <Text style={[styles.topicPillText, { color: meta.color }]}>#{meta.label}</Text>
            </View>
          </View>
          {item.description ? (
            <Text style={styles.roomDescription} numberOfLines={2}>
              {item.description}
            </Text>
          ) : null}
          <View style={styles.roomMetaRow}>
            <Ionicons name="chatbubble-ellipses-outline" size={13} color={colors.textSecondary} />
            <Text style={styles.roomMetaText}>{formatCount(item.messagesCount)} pesan</Text>
            <View style={styles.publicDot} />
            <Text style={styles.roomMetaText}>Public room</Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </Pressable>
    );
  };

  const renderSnippet = ({ item }: { item: Snippet }) => {
    const langColor = snippetLanguageColor(item.language);

    return (
      <View style={styles.snippetCard}>
        <Pressable
          onPress={() => router.push(`/snippet/${item._id}`)}
          accessibilityRole="button"
          accessibilityLabel={`Open snippet ${item.title}`}
          style={({ pressed }) => [styles.snippetMain, pressed && styles.pressed]}
        >
          <View style={styles.snippetHeader}>
            <View style={[styles.langBadge, { backgroundColor: `${langColor}22`, borderColor: `${langColor}66` }]}>
              <View style={[styles.langDot, { backgroundColor: langColor }]} />
              <Text style={[styles.langText, { color: langColor }]}>{item.language}</Text>
            </View>
            <Text style={styles.timeText}>{formatRelativeTime(item.createdAt)}</Text>
          </View>

          <Text style={styles.snippetTitle}>{item.title}</Text>
          {item.description ? (
            <Text style={styles.snippetDescription} numberOfLines={2}>
              {item.description}
            </Text>
          ) : null}

          <CodeBlock code={item.code.split("\n").slice(0, 5).join("\n")} language={item.language} compact />

          {item.tags.length > 0 ? (
            <View style={styles.tagsRow}>
              {item.tags.map((tag) => (
                <Text key={tag} style={styles.tagText}>
                  #{tag}
                </Text>
              ))}
            </View>
          ) : null}
        </Pressable>

        <View style={styles.snippetFooter}>
          <Pressable
            onPress={() => router.push(`/profile/${item.user.username}`)}
            accessibilityRole="button"
            accessibilityLabel={`Open ${item.user.username}`}
            style={styles.authorRow}
          >
            <Avatar user={item.user} size={24} />
            <Text style={styles.authorName} numberOfLines={1}>
              {item.user.username}
            </Text>
          </Pressable>
          <View style={styles.snippetActions}>
            <Pressable
              onPress={() => snippetsState.toggleLike(item._id)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={item.isLiked ? "Unlike snippet" : "Like snippet"}
              style={({ pressed }) => [styles.likeButton, pressed && styles.pressed]}
            >
              <Ionicons
                name={item.isLiked ? "heart" : "heart-outline"}
                size={16}
                color={item.isLiked ? colors.like : colors.textSecondary}
              />
              <Text style={[styles.likeCount, item.isLiked && { color: colors.like }]}>
                {item.likesCount}
              </Text>
            </Pressable>
            {item.user._id === currentUser?._id ? (
              <Pressable
                onPress={() => snippetsState.deleteSnippet(item._id)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Delete snippet"
                style={({ pressed }) => [styles.likeButton, pressed && styles.pressed]}
              >
                <Ionicons name="trash-outline" size={16} color={colors.textSecondary} />
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    );
  };

  const createLabel = segment === "rooms" ? "Buat room baru" : "Bagikan snippet";

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Rooms</Text>
        <Pressable
          onPress={() => router.push(segment === "rooms" ? "/room-new" : "/snippet-new")}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={createLabel}
          style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
        >
          <Ionicons name="add" size={26} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.segmentRow}>
        <Pressable
          onPress={() => setSegment("rooms")}
          accessibilityRole="button"
          style={[styles.segment, segment === "rooms" && styles.segmentActive]}
        >
          <Ionicons
            name="chatbubbles-outline"
            size={16}
            color={segment === "rooms" ? colors.text : colors.textSecondary}
          />
          <Text style={[styles.segmentText, segment === "rooms" && styles.segmentTextActive]}>
            Ruangan
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setSegment("snippets")}
          accessibilityRole="button"
          style={[styles.segment, segment === "snippets" && styles.segmentActive]}
        >
          <Ionicons
            name="code-slash-outline"
            size={16}
            color={segment === "snippets" ? colors.text : colors.textSecondary}
          />
          <Text style={[styles.segmentText, segment === "snippets" && styles.segmentTextActive]}>
            Snippet
          </Text>
        </Pressable>
      </View>

      {segment === "rooms" ? (
        <FlatList
          data={roomsState.rooms}
          keyExtractor={(item) => item._id}
          renderItem={renderRoom}
          ListEmptyComponent={
            roomsState.isLoading ? (
              <View style={styles.loading}>
                <ActivityIndicator color={colors.blue} />
              </View>
            ) : (
              <EmptyState
                icon="chatbubbles-outline"
                title="Belum ada room"
                subtitle="Buat public room pertama untuk komunitas."
              />
            )
          }
          refreshControl={
            <RefreshControl
              refreshing={roomsState.isRefetching}
              onRefresh={() => {
                roomsState.refetch();
              }}
              tintColor={colors.text}
            />
          }
          contentContainerStyle={{ paddingBottom: 92 }}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <FlatList
          data={snippetsState.snippets}
          keyExtractor={(item) => item._id}
          renderItem={renderSnippet}
          ListHeaderComponent={
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              {SNIPPET_FILTERS.map((item) => (
                <Pressable
                  key={item}
                  onPress={() => setLanguage(item)}
                  accessibilityRole="button"
                  style={[styles.filterChip, language === item && styles.filterChipActive]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      language === item && styles.filterChipTextActive,
                    ]}
                  >
                    {item === "all" ? "Semua" : item}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          }
          ListEmptyComponent={
            snippetsState.isLoading ? (
              <View style={styles.loading}>
                <ActivityIndicator color={colors.blue} />
              </View>
            ) : (
              <EmptyState
                icon="code-slash-outline"
                title="Belum ada snippet"
                subtitle="Bagikan potongan kode keren pertamamu untuk komunitas."
              />
            )
          }
          ListFooterComponent={
            snippetsState.isFetchingNextPage ? (
              <ActivityIndicator color={colors.blue} style={styles.footerLoader} />
            ) : undefined
          }
          refreshControl={
            <RefreshControl
              refreshing={snippetsState.isRefetching}
              onRefresh={() => {
                snippetsState.refetch();
              }}
              tintColor={colors.text}
            />
          }
          onEndReached={() => {
            if (snippetsState.hasNextPage) snippetsState.fetchNextPage();
          }}
          onEndReachedThreshold={0.5}
          contentContainerStyle={{ paddingBottom: 92 }}
          showsVerticalScrollIndicator={false}
        />
      )}

      <Pressable
        onPress={() => router.push(segment === "rooms" ? "/room-new" : "/snippet-new")}
        accessibilityRole="button"
        accessibilityLabel={createLabel}
        style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
      >
        <Ionicons name="add" size={28} color={colors.white} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  headerTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "800",
  },
  headerButton: {
    width: 38,
    height: 38,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentRow: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  segment: {
    flex: 1,
    height: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  segmentActive: {
    borderColor: colors.blue,
    backgroundColor: colors.blueSoft,
  },
  segmentText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: "700",
  },
  segmentTextActive: {
    color: colors.text,
  },
  roomCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginHorizontal: 16,
    marginBottom: 10,
    padding: 14,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  roomIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  roomBody: {
    flex: 1,
    minWidth: 0,
  },
  roomTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  roomName: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
    flexShrink: 1,
  },
  topicPill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 1,
  },
  topicPillText: {
    fontSize: 10,
    fontWeight: "700",
  },
  roomDescription: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 3,
  },
  roomMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 7,
  },
  roomMetaText: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  publicDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.textMuted,
    marginHorizontal: 2,
  },
  snippetCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: "hidden",
  },
  snippetMain: {
    padding: 14,
  },
  snippetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  langBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  langDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  langText: {
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  timeText: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  snippetTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
    marginTop: 10,
  },
  snippetDescription: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 4,
  },
  tagsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },
  tagText: {
    color: colors.blue,
    fontSize: 12,
    fontWeight: "600",
  },
  snippetFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  authorName: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "600",
  },
  snippetActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  likeButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  likeCount: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  filterRow: {
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  filterChip: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  filterChipActive: {
    borderColor: colors.blue,
    backgroundColor: colors.blueSoft,
  },
  filterChipText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  filterChipTextActive: {
    color: colors.text,
  },
  loading: {
    paddingVertical: 48,
    alignItems: "center",
  },
  footerLoader: {
    paddingVertical: 20,
  },
  pressed: {
    opacity: 0.8,
  },
  fab: {
    position: "absolute",
    right: 18,
    bottom: 18,
    width: 56,
    height: 56,
    borderRadius: 999,
    backgroundColor: colors.blue,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  fabPressed: {
    backgroundColor: colors.bluePressed,
  },
});
