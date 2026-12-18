import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Avatar from "../../components/Avatar";
import DevoraLogo from "../../components/DevoraLogo";
import EmptyState from "../../components/EmptyState";
import PostCard from "../../components/PostCard";
import { colors, radii } from "../../constants/theme";
import { useCurrentUser } from "../../../hooks/useCurrentUser";
import { useNotifications } from "../../../hooks/useNotification";
import { usePosts } from "../../../hooks/usePost";

type Feed = "for-you" | "following";

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { currentUser } = useCurrentUser();
  const { unreadCount } = useNotifications();
  const [feed, setFeed] = useState<Feed>("for-you");
  const {
    posts,
    isLoading,
    isRefetching,
    isFetchingNextPage,
    hasNextPage,
    error,
    refetch,
    fetchNextPage,
    toggleLike,
    deletePost,
  } = usePosts(undefined, feed);

  const openProfile = (username: string) => {
    if (username === currentUser?.username) {
      router.push("/profile");
      return;
    }

    router.push(`/profile/${username}`);
  };

  const renderEmpty = () => {
    if (isLoading) {
      return (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.text} />
        </View>
      );
    }

    if (error) {
      return (
        <EmptyState
          icon="cloud-offline-outline"
          title="Beranda gagal dimuat"
          subtitle="Server belum menjawab. Coba muat ulang sebentar lagi."
          actionLabel="Coba lagi"
          onAction={() => refetch()}
        />
      );
    }

    if (feed === "following") {
      return (
        <EmptyState
          icon="people-outline"
          title="Belum ada postingan dari yang kamu ikuti"
          subtitle="Ikuti beberapa orang dulu, nanti postingan mereka masuk ke tab ini."
          actionLabel="Cari orang"
          onAction={() => router.push("/search")}
        />
      );
    }

    return (
      <EmptyState
        icon="create-outline"
        title="Belum ada postingan"
        subtitle="Mulai dari progres hari ini, error yang lagi kamu kejar, atau pertanyaan buat komunitas."
        actionLabel="Tulis postingan"
        onAction={() => router.push("/compose")}
      />
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.push("/profile")}
          accessibilityRole="button"
          accessibilityLabel="Buka profil kamu"
          hitSlop={6}
        >
          <Avatar user={currentUser} size={32} />
        </Pressable>
        <DevoraLogo size={26} />
        <View style={styles.topBarActions}>
          <Pressable
            onPress={() => router.push("/search")}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Cari"
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          >
            <Ionicons name="search-outline" size={21} color={colors.text} />
          </Pressable>
          <Pressable
            onPress={() => router.push("/notifications")}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={
              unreadCount > 0 ? `Notifikasi, ${unreadCount} belum dibaca` : "Notifikasi"
            }
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          >
            <Ionicons name="notifications-outline" size={21} color={colors.text} />
            {unreadCount > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {unreadCount > 99 ? "99+" : unreadCount}
                </Text>
              </View>
            ) : null}
          </Pressable>
        </View>
      </View>

      <View style={styles.feedTabs}>
        <Pressable
          style={styles.feedTab}
          onPress={() => setFeed("for-you")}
          accessibilityRole="tab"
          accessibilityLabel="Untukmu"
          accessibilityState={{ selected: feed === "for-you" }}
        >
          <Text style={[styles.feedTabText, feed === "for-you" && styles.feedTabTextActive]}>
            Untukmu
          </Text>
          {feed === "for-you" ? <View style={styles.feedIndicator} /> : null}
        </Pressable>
        <Pressable
          style={styles.feedTab}
          onPress={() => setFeed("following")}
          accessibilityRole="tab"
          accessibilityLabel="Mengikuti"
          accessibilityState={{ selected: feed === "following" }}
        >
          <Text style={[styles.feedTabText, feed === "following" && styles.feedTabTextActive]}>
            Mengikuti
          </Text>
          {feed === "following" ? <View style={styles.feedIndicator} /> : null}
        </Pressable>
      </View>

      <FlatList
        data={posts}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <PostCard
            post={item}
            onPress={() => router.push(`/post/${item._id}`)}
            onAvatarPress={() => openProfile(item.user.username)}
            onLike={() => toggleLike(item._id)}
            onReply={() => router.push(`/post/${item._id}`)}
            onDelete={
              item.user._id === currentUser?._id ? () => deletePost(item._id) : undefined
            }
          />
        )}
        ListEmptyComponent={renderEmpty}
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
        showsVerticalScrollIndicator={false}
      />

      <Pressable
        onPress={() => router.push("/compose")}
        accessibilityRole="button"
        accessibilityLabel="Tulis postingan baru"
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
  topBar: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  topBarActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  badge: {
    position: "absolute",
    top: 4,
    right: 4,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: colors.blue,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  badgeText: {
    color: colors.onAccent,
    fontSize: 9,
    fontWeight: "800",
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    backgroundColor: colors.surfaceElevated,
  },
  feedTabs: {
    flexDirection: "row",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  feedTab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 12,
  },
  feedTabText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: "600",
    paddingBottom: 11,
  },
  feedTabTextActive: {
    color: colors.text,
    fontWeight: "700",
  },
  feedIndicator: {
    height: 2,
    width: 44,
    backgroundColor: colors.blue,
  },
  loading: {
    paddingVertical: 48,
    alignItems: "center",
  },
  footerLoader: {
    paddingVertical: 20,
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
