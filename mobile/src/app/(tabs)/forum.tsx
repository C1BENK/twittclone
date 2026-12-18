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
import EmptyState from "../../components/EmptyState";
import TechIcon from "../../components/TechIcon";
import { getTopicMeta, TOPICS } from "../../constants/devora";
import { colors, radii } from "../../constants/theme";
import { useCurrentUser } from "../../../hooks/useCurrentUser";
import { useThreads } from "../../../hooks/useForum";
import { formatCount, formatRelativeTime } from "../../../utils/format";
import type { Thread } from "../../../utils/types";

const FILTERS = [{ value: "all", label: "Semua" }, ...TOPICS.map((t) => ({ value: t.value, label: t.label }))];

export default function ForumScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { currentUser } = useCurrentUser();
  const [category, setCategory] = useState("all");
  const {
    threads,
    isLoading,
    isRefetching,
    isFetchingNextPage,
    hasNextPage,
    error,
    refetch,
    fetchNextPage,
    toggleLike,
  } = useThreads(category);

  const renderThread = ({ item }: { item: Thread }) => {
    const meta = getTopicMeta(item.category);

    return (
      <View style={styles.card}>
        <Pressable
          onPress={() => router.push(`/forum/${item._id}`)}
          accessibilityRole="button"
          accessibilityLabel={`Open discussion ${item.title}`}
          style={({ pressed }) => [styles.cardMain, pressed && styles.pressed]}
        >
          <View style={styles.cardTop}>
            <View style={[styles.categoryPill, { backgroundColor: `${meta.color}1a`, borderColor: `${meta.color}40` }]}>
              <TechIcon tech={meta.tech} size={13} color={meta.color} />
              <Text style={[styles.categoryText, { color: meta.color }]}>{meta.label}</Text>
            </View>
            {item.isSolved ? (
              <View style={styles.solvedPill}>
                <Ionicons name="checkmark-circle" size={12} color={colors.repost} />
                <Text style={styles.solvedText}>Terjawab</Text>
              </View>
            ) : null}
            <Text style={styles.timeText}>{formatRelativeTime(item.createdAt)}</Text>
          </View>

          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.body} numberOfLines={3}>
            {item.body}
          </Text>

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

        <View style={styles.cardFooter}>
          <Pressable
            onPress={() => {
              if (item.user.username === currentUser?.username) {
                router.push("/profile");
                return;
              }
              router.push(`/profile/${item.user.username}`);
            }}
            accessibilityRole="button"
            style={styles.authorRow}
          >
            <Avatar user={item.user} size={24} />
            <Text style={styles.authorName} numberOfLines={1}>
              {item.user.username}
            </Text>
          </Pressable>

          <View style={styles.statsRow}>
            <Pressable
              onPress={() => toggleLike(item._id)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={item.isLiked ? "Batal suka diskusi" : "Suka diskusi"}
              style={({ pressed }) => [styles.statButton, pressed && styles.pressed]}
            >
              <Ionicons
                name={item.isLiked ? "heart" : "heart-outline"}
                size={15}
                color={item.isLiked ? colors.like : colors.textSecondary}
              />
              <Text style={[styles.statText, item.isLiked && { color: colors.like }]}>
                {item.likesCount}
              </Text>
            </Pressable>
            <View style={styles.statButton}>
              <Ionicons name="chatbubble-outline" size={14} color={colors.textSecondary} />
              <Text style={styles.statText}>{formatCount(item.repliesCount)}</Text>
            </View>
            <View style={styles.statButton}>
              <Ionicons name="eye-outline" size={15} color={colors.textSecondary} />
              <Text style={styles.statText}>{formatCount(item.viewsCount)}</Text>
            </View>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.headerTitle}>Forum Diskusi</Text>
          <Text style={styles.headerSubtitle}>Tanya jawab seputar coding</Text>
        </View>
        <Pressable
          onPress={() => router.push("/forum-new")}
          accessibilityRole="button"
          accessibilityLabel="Buat diskusi baru"
          style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
        >
          <Ionicons name="add" size={22} color={colors.text} />
        </Pressable>
      </View>

      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {FILTERS.map((item) => (
            <Pressable
              key={item.value}
              onPress={() => setCategory(item.value)}
              accessibilityRole="button"
              accessibilityLabel={`Filter ${item.label}`}
              accessibilityState={{ selected: category === item.value }}
              style={[styles.filterChip, category === item.value && styles.filterChipActive]}
            >
              <Text
                style={[
                  styles.filterChipText,
                  category === item.value && styles.filterChipTextActive,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={threads}
        keyExtractor={(item) => item._id}
        renderItem={renderThread}
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.loading}>
              <ActivityIndicator color={colors.text} />
            </View>
          ) : error ? (
            <EmptyState
              icon="cloud-offline-outline"
              title="Forum gagal dimuat"
              subtitle="Coba muat ulang beberapa detik lagi."
              actionLabel="Coba lagi"
              onAction={() => refetch()}
            />
          ) : (
            <EmptyState
              icon="newspaper-outline"
              title="Belum ada diskusi"
              subtitle="Buka topik kalau ada yang bikin macet, atau bagikan hal yang baru kamu pelajari."
              actionLabel="Buat diskusi"
              onAction={() => router.push("/forum-new")}
            />
          )
        }
        ListFooterComponent={
          isFetchingNextPage ? (
            <ActivityIndicator color={colors.text} style={styles.footerLoader} />
          ) : undefined
        }
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              refetch();
            }}
            tintColor={colors.text}
          />
        }
        onEndReached={() => {
          if (hasNextPage) fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        contentContainerStyle={{ paddingBottom: 96 }}
        showsVerticalScrollIndicator={false}
      />

      <Pressable
        onPress={() => router.push("/forum-new")}
        accessibilityRole="button"
        accessibilityLabel="Buat diskusi baru"
        style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
      >
        <Ionicons name="add" size={24} color={colors.onAccent} />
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 10,
  },
  headerCopy: {
    flex: 1,
  },
  headerTitle: {
    color: colors.text,
    fontSize: 19,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 1,
  },
  headerButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  filterRow: {
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  filterChip: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 6,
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
  card: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: "hidden",
  },
  cardMain: {
    padding: 14,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  categoryPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  categoryText: {
    fontSize: 10,
    fontWeight: "800",
  },
  solvedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(63,185,80,0.12)",
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  solvedText: {
    color: colors.repost,
    fontSize: 10,
    fontWeight: "800",
  },
  timeText: {
    color: colors.textSecondary,
    fontSize: 12,
    marginLeft: "auto",
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
    lineHeight: 22,
    marginTop: 10,
  },
  body: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
  },
  tagsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  tagText: {
    color: colors.blue,
    fontSize: 12,
    fontWeight: "600",
  },
  cardFooter: {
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
    flexShrink: 1,
  },
  authorName: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "600",
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  statButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  statText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
  },
  loading: {
    paddingVertical: 48,
    alignItems: "center",
  },
  footerLoader: {
    paddingVertical: 20,
  },
  pressed: {
    opacity: 0.75,
  },
  fab: {
    position: "absolute",
    right: 16,
    bottom: 16,
    width: 50,
    height: 50,
    borderRadius: 14,
    backgroundColor: colors.blue,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 5,
  },
  fabPressed: {
    backgroundColor: colors.bluePressed,
  },
});
