import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Avatar from "../../components/Avatar";
import ConfirmDialog from "../../components/ConfirmDialog";
import EmptyState from "../../components/EmptyState";
import { colors, radii } from "../../constants/theme";
import { useCurrentUser } from "../../../hooks/useCurrentUser";
import { useCollabs } from "../../../hooks/useCollab";
import { formatRelativeTime } from "../../../utils/format";
import type { Collab } from "../../../utils/types";

type Filter = "open" | "all";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "open", label: "Buka" },
  { value: "all", label: "Semua" },
];

const openProjectUrl = (url: string) => {
  const trimmed = url.trim();
  if (!trimmed) return;
  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  Linking.openURL(normalized).catch(() => {});
};

export default function CollabScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { currentUser } = useCurrentUser();
  const [filter, setFilter] = useState<Filter>("open");
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const {
    collabs,
    isLoading,
    isRefetching,
    isFetchingNextPage,
    hasNextPage,
    refetch,
    fetchNextPage,
    toggleInterest,
    toggleStatus,
    deleteCollab,
  } = useCollabs(filter === "open" ? "open" : "all");

  const openProfile = (username: string) => {
    if (username === currentUser?.username) {
      router.push("/profile");
      return;
    }
    router.push(`/profile/${username}`);
  };

  const renderCollab = ({ item }: { item: Collab }) => {
    const isOwn = item.user._id === currentUser?._id;
    const isClosed = item.status === "closed";
    const canInterest = !isOwn && !isClosed;

    return (
      <View style={[styles.card, isClosed && styles.cardClosed]}>
        <View style={styles.cardTop}>
          <View style={[styles.statusPill, isClosed ? styles.statusClosed : styles.statusOpen]}>
            <View style={[styles.statusDot, { backgroundColor: isClosed ? colors.textMuted : colors.repost }]} />
            <Text style={[styles.statusText, { color: isClosed ? colors.textSecondary : colors.repost }]}>
              {isClosed ? "Ditutup" : "Buka"}
            </Text>
          </View>
          <Text style={styles.timeText}>{formatRelativeTime(item.createdAt)}</Text>
        </View>

        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.description}>{item.description}</Text>

        {item.rolesNeeded.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Peran dibutuhkan</Text>
            <View style={styles.chipsRow}>
              {item.rolesNeeded.map((role) => (
                <View key={role} style={styles.roleChip}>
                  <Ionicons name="person-add-outline" size={12} color={colors.blue} />
                  <Text style={styles.roleText}>{role}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {item.skills.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Skill dicari</Text>
            <View style={styles.chipsRow}>
              {item.skills.map((skill) => (
                <View key={skill} style={styles.skillChip}>
                  <Text style={styles.skillText}>{skill}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {item.projectUrl ? (
          <Pressable
            onPress={() => openProjectUrl(item.projectUrl)}
            accessibilityRole="link"
            accessibilityLabel="Buka link proyek"
            style={({ pressed }) => [styles.projectLink, pressed && styles.pressed]}
          >
            <Ionicons name="link-outline" size={15} color={colors.blue} />
            <Text style={styles.projectLinkText} numberOfLines={1}>
              {item.projectUrl.replace(/^https?:\/\//i, "")}
            </Text>
            <Ionicons name="open-outline" size={13} color={colors.blue} />
          </Pressable>
        ) : null}

        <View style={styles.footer}>
          <Pressable
            onPress={() => openProfile(item.user.username)}
            accessibilityRole="button"
            style={styles.authorRow}
          >
            <Avatar user={item.user} size={26} />
            <View style={styles.authorTextWrap}>
              <Text style={styles.authorName} numberOfLines={1}>
                {item.user.firstName} {item.user.lastName}
              </Text>
              <Text style={styles.authorUsername} numberOfLines={1}>
                @{item.user.username}
              </Text>
            </View>
          </Pressable>

          <View style={styles.footerRight}>
            <View style={styles.interestedCount}>
              <Ionicons name="people-outline" size={15} color={colors.textSecondary} />
              <Text style={styles.interestedCountText}>{item.interestedCount}</Text>
            </View>

            {isOwn ? (
              <>
                <Pressable
                  onPress={() => toggleStatus(item._id)}
                  accessibilityRole="button"
                  accessibilityLabel={isClosed ? "Buka kembali proyek" : "Tutup proyek"}
                  style={({ pressed }) => [styles.ownerButton, pressed && styles.pressed]}
                >
                  <Ionicons
                    name={isClosed ? "refresh-outline" : "lock-closed-outline"}
                    size={14}
                    color={colors.textSecondary}
                  />
                </Pressable>
                <Pressable
                  onPress={() => setDeleteTarget(item._id)}
                  accessibilityRole="button"
                  accessibilityLabel="Hapus proyek kolaborasi"
                  style={({ pressed }) => [styles.ownerButton, pressed && styles.pressed]}
                >
                  <Ionicons name="trash-outline" size={15} color={colors.danger} />
                </Pressable>
              </>
            ) : (
              <Pressable
                onPress={() => toggleInterest(item._id)}
                disabled={!canInterest}
                accessibilityRole="button"
                accessibilityLabel={item.isInterested ? "Batalkan ketertarikan" : "Tertarik berkolaborasi"}
                style={({ pressed }) => [
                  styles.interestButton,
                  item.isInterested && styles.interestButtonActive,
                  !canInterest && styles.interestButtonDisabled,
                  pressed && canInterest && styles.pressed,
                ]}
              >
                <Ionicons
                  name={item.isInterested ? "checkmark" : "hand-left-outline"}
                  size={14}
                  color={item.isInterested ? colors.onAccent : colors.text}
                />
                <Text
                  style={[
                    styles.interestButtonText,
                    item.isInterested && styles.interestButtonTextActive,
                  ]}
                >
                  {item.isInterested ? "Tertarik" : "Saya tertarik"}
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Collab</Text>
          <Text style={styles.headerSubtitle}>Cari partner untuk proyek codingmu</Text>
        </View>
      </View>

      <View style={styles.filterRow}>
        {FILTERS.map((item) => (
          <Pressable
            key={item.value}
            onPress={() => setFilter(item.value)}
            accessibilityRole="button"
            style={[styles.filterChip, filter === item.value && styles.filterChipActive]}
          >
            <Text style={[styles.filterText, filter === item.value && styles.filterTextActive]}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <FlatList
        data={collabs}
        keyExtractor={(item) => item._id}
        renderItem={renderCollab}
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.loading}>
              <ActivityIndicator color={colors.text} />
            </View>
          ) : (
            <EmptyState
              icon="git-network-outline"
              title={filter === "open" ? "Belum ada proyek yang buka" : "Belum ada proyek kolaborasi"}
              subtitle="Ceritakan ide proyekmu dan peran yang masih kosong, biar orang tahu harus bantu di bagian mana."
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
        onPress={() => router.push("/collab-new")}
        accessibilityRole="button"
        accessibilityLabel="Buat proyek kolaborasi"
        style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
      >
        <Ionicons name="add" size={24} color={colors.onAccent} />
      </Pressable>

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Hapus proyek?"
        message="Proyek kolaborasi ini akan dihapus permanen dari Devora."
        confirmLabel="Hapus"
        cancelLabel="Batal"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteCollab(deleteTarget);
          setDeleteTarget(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 10,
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
  filterRow: {
    flexDirection: "row",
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
  filterText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  filterTextActive: {
    color: colors.text,
  },
  card: {
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 14,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cardClosed: {
    opacity: 0.82,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: 6,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderWidth: 1,
  },
  statusOpen: {
    borderColor: "rgba(0,186,124,0.4)",
    backgroundColor: "rgba(0,186,124,0.1)",
  },
  statusClosed: {
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "800",
  },
  timeText: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  title: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "800",
    marginTop: 10,
    lineHeight: 23,
  },
  description: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 5,
  },
  section: {
    marginTop: 12,
  },
  sectionLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  roleChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.blueSoft,
    borderRadius: 6,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  roleText: {
    color: colors.blue,
    fontSize: 12,
    fontWeight: "700",
  },
  skillChip: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceElevated,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  skillText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "600",
    fontFamily: "monospace",
  },
  projectLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 12,
    backgroundColor: colors.blueSoft,
    borderRadius: radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  projectLinkText: {
    flex: 1,
    color: colors.blue,
    fontSize: 13,
    fontWeight: "600",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  authorRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minWidth: 0,
  },
  authorTextWrap: {
    flexShrink: 1,
    minWidth: 0,
  },
  authorName: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  authorUsername: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  footerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  interestedCount: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginRight: 2,
  },
  interestedCountText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "700",
  },
  ownerButton: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
  },
  interestButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.blue,
    backgroundColor: "transparent",
  },
  interestButtonActive: {
    backgroundColor: colors.blue,
  },
  interestButtonDisabled: {
    opacity: 0.45,
  },
  interestButtonText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  interestButtonTextActive: {
    color: colors.onAccent,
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
