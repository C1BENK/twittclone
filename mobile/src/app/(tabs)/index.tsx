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
import EmptyState from "../../components/EmptyState";
import PostCard from "../../components/PostCard";
import XLogo from "../../components/XLogo";
import { colors } from "../../constants/theme";
import { useCurrentUser } from "../../../hooks/useCurrentUser";
import { usePosts } from "../../../hooks/usePost";

type Feed = "for-you" | "following";

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { currentUser } = useCurrentUser();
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
          <ActivityIndicator color={colors.blue} />
        </View>
      );
    }

    if (error) {
      return (
        <EmptyState
          icon="cloud-offline-outline"
          title="Something went wrong"
          subtitle="We couldn't load your timeline. Pull to refresh and try again."
        />
      );
    }

    if (feed === "following") {
      return (
        <EmptyState
          icon="people-outline"
          title="Nothing to see here — yet"
          subtitle="Follow people to see their posts in this timeline."
        />
      );
    }

    return (
      <EmptyState
        icon="sparkles-outline"
        title="Welcome to your timeline"
        subtitle="When people post, their posts will show up here."
      />
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <Avatar user={currentUser} size={32} onPress={() => router.push("/profile")} />
        <XLogo size={26} />
        <Pressable
          onPress={() => router.push("/search")}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Search"
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
        >
          <Ionicons name="search-outline" size={22} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.feedTabs}>
        <Pressable style={styles.feedTab} onPress={() => setFeed("for-you")}>
          <Text style={[styles.feedTabText, feed === "for-you" && styles.feedTabTextActive]}>
            For you
          </Text>
          {feed === "for-you" ? <View style={styles.feedIndicator} /> : null}
        </Pressable>
        <Pressable style={styles.feedTab} onPress={() => setFeed("following")}>
          <Text style={[styles.feedTabText, feed === "following" && styles.feedTabTextActive]}>
            Following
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
            <ActivityIndicator color={colors.blue} style={styles.footerLoader} />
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
        accessibilityLabel="Compose post"
        style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
      >
        <Ionicons name="pencil" size={22} color={colors.white} />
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
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 999,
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
    paddingTop: 14,
  },
  feedTabText: {
    color: colors.textSecondary,
    fontSize: 15,
    fontWeight: "600",
    paddingBottom: 12,
  },
  feedTabTextActive: {
    color: colors.text,
    fontWeight: "700",
  },
  feedIndicator: {
    height: 3,
    width: 56,
    borderRadius: 999,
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
    bottom: 18,
    width: 54,
    height: 54,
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
