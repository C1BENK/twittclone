import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import EmptyState from "../../components/EmptyState";
import PostCard from "../../components/PostCard";
import UserRow from "../../components/UserRow";
import { colors } from "../../constants/theme";
import { useCurrentUser } from "../../../hooks/useCurrentUser";
import { useDebounce } from "../../../hooks/useDebounce";
import { useFollow } from "../../../hooks/useFollow";
import { useDeletePost, useLikePost } from "../../../hooks/usePost";
import { useSearchPosts, useSearchUsers, useSuggestedUsers } from "../../../hooks/useSearch";

type SearchTab = "people" | "posts";

export default function SearchScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { currentUser } = useCurrentUser();
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<SearchTab>("people");
  const debouncedQuery = useDebounce(query, 350);
  const trimmedQuery = debouncedQuery.trim();
  const isSearching = trimmedQuery.length >= 2;

  const usersQuery = useSearchUsers(debouncedQuery);
  const postsQuery = useSearchPosts(debouncedQuery);
  const suggestedQuery = useSuggestedUsers();
  const followMutation = useFollow();
  const likeMutation = useLikePost();
  const deleteMutation = useDeletePost();

  const openProfile = (username: string) => {
    if (username === currentUser?.username) {
      router.push("/profile");
      return;
    }

    router.push(`/profile/${username}`);
  };

  const renderPeople = () => {
    if (!isSearching) {
      return (
        <FlatList
          data={suggestedQuery.users}
          keyExtractor={(item) => item._id}
          ListHeaderComponent={<Text style={styles.sectionTitle}>Suggested for you</Text>}
          renderItem={({ item }) => (
            <UserRow
              user={item}
              onPress={() => openProfile(item.username)}
              onFollow={() => followMutation.mutate(item._id)}
              isFollowing={Boolean(item.isFollowing)}
              requested={Boolean(item.hasRequested)}
              followLoading={followMutation.isPending}
            />
          )}
          ListEmptyComponent={
            suggestedQuery.isLoading ? (
              <View style={styles.loading}>
                <ActivityIndicator color={colors.blue} />
              </View>
            ) : (
              <EmptyState
                icon="people-outline"
                title="Find people to follow"
                subtitle="Search by name or @username to discover accounts."
              />
            )
          }
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        />
      );
    }

    return (
      <FlatList
        data={usersQuery.users}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <UserRow
            user={item}
            onPress={() => openProfile(item.username)}
            onFollow={() => followMutation.mutate(item._id)}
            isFollowing={Boolean(item.isFollowing)}
              requested={Boolean(item.hasRequested)}
            followLoading={followMutation.isPending}
          />
        )}
        ListEmptyComponent={
          usersQuery.isLoading ? (
            <View style={styles.loading}>
              <ActivityIndicator color={colors.blue} />
            </View>
          ) : (
            <EmptyState
              icon="search-outline"
              title={`No results for "${trimmedQuery}"`}
              subtitle="Try searching for a different name or @username."
            />
          )
        }
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />
    );
  };

  const renderPosts = () => (
    <FlatList
      data={postsQuery.posts}
      keyExtractor={(item) => item._id}
      renderItem={({ item }) => (
        <PostCard
          post={item}
          onPress={() => router.push(`/post/${item._id}`)}
          onAvatarPress={() => openProfile(item.user.username)}
          onLike={() => likeMutation.mutate(item._id)}
          onReply={() => router.push(`/post/${item._id}`)}
          onDelete={
            item.user._id === currentUser?._id
              ? () => deleteMutation.mutate(item._id)
              : undefined
          }
        />
      )}
      ListEmptyComponent={
        postsQuery.isLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.blue} />
          </View>
        ) : (
          <EmptyState
            icon="document-text-outline"
            title={`No posts for "${trimmedQuery}"`}
            subtitle="Try a different keyword or search for people instead."
          />
        )
      }
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    />
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.searchBarWrap}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={colors.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search"
            placeholderTextColor={colors.textSecondary}
            style={styles.searchInput}
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {query.length > 0 ? (
            <Pressable
              onPress={() => setQuery("")}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
            >
              <Ionicons name="close" size={18} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {isSearching ? (
        <View style={styles.tabs}>
          <Pressable style={styles.tab} onPress={() => setTab("people")}>
            <Text style={[styles.tabText, tab === "people" && styles.tabTextActive]}>People</Text>
            {tab === "people" ? <View style={styles.tabIndicator} /> : null}
          </Pressable>
          <Pressable style={styles.tab} onPress={() => setTab("posts")}>
            <Text style={[styles.tabText, tab === "posts" && styles.tabTextActive]}>Posts</Text>
            {tab === "posts" ? <View style={styles.tabIndicator} /> : null}
          </Pressable>
        </View>
      ) : null}

      {trimmedQuery.length === 1 ? (
        <EmptyState
          icon="search-outline"
          title="Search X"
          subtitle="Search for people or posts. Try a name, @username, or keyword."
        />
      ) : tab === "people" || !isSearching ? (
        renderPeople()
      ) : (
        renderPosts()
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  searchBarWrap: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  searchBar: {
    height: 42,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surfaceElevated,
    borderRadius: 999,
    paddingHorizontal: 14,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    paddingVertical: 0,
  },
  tabs: {
    flexDirection: "row",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingTop: 12,
  },
  tabText: {
    color: colors.textSecondary,
    fontSize: 15,
    fontWeight: "600",
    paddingBottom: 12,
  },
  tabTextActive: {
    color: colors.text,
    fontWeight: "700",
  },
  tabIndicator: {
    height: 3,
    width: 48,
    borderRadius: 999,
    backgroundColor: colors.blue,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "800",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  loading: {
    paddingVertical: 40,
    alignItems: "center",
  },
});
