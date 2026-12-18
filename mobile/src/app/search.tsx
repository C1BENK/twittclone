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

import EmptyState from "../components/EmptyState";
import PostCard from "../components/PostCard";
import UserRow from "../components/UserRow";
import { colors } from "../constants/theme";
import { useCurrentUser } from "../../hooks/useCurrentUser";
import { useDebounce } from "../../hooks/useDebounce";
import { useFollow } from "../../hooks/useFollow";
import { useDeletePost, useLikePost } from "../../hooks/usePost";
import { useSearchPosts, useSearchUsers, useSuggestedUsers } from "../../hooks/useSearch";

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
          ListHeaderComponent={<Text style={styles.sectionTitle}>Saran untuk diikuti</Text>}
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
                <ActivityIndicator color={colors.text} />
              </View>
            ) : suggestedQuery.error ? (
              <EmptyState
                icon="cloud-offline-outline"
                title="Saran akun gagal dimuat"
                subtitle="Coba muat ulang beberapa detik lagi."
                actionLabel="Coba lagi"
                onAction={() => suggestedQuery.refetch()}
              />
            ) : (
              <EmptyState
                icon="people-outline"
                title="Belum ada saran akun"
                subtitle="Pakai kolom pencarian buat cari nama atau @username."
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
              <ActivityIndicator color={colors.text} />
            </View>
          ) : usersQuery.error ? (
            <EmptyState
              icon="cloud-offline-outline"
              title="Pencarian gagal"
              subtitle="Server belum menjawab. Coba lagi sebentar."
              actionLabel="Coba lagi"
              onAction={() => usersQuery.refetch()}
            />
          ) : (
            <EmptyState
              icon="search-outline"
              title={`Tidak ada hasil untuk "${trimmedQuery}"`}
              subtitle="Coba ejaan lain, atau cari pakai @username."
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
            <ActivityIndicator color={colors.text} />
          </View>
        ) : postsQuery.error ? (
          <EmptyState
            icon="cloud-offline-outline"
            title="Pencarian gagal"
            subtitle="Server belum menjawab. Coba lagi sebentar."
            actionLabel="Coba lagi"
            onAction={() => postsQuery.refetch()}
          />
        ) : (
          <EmptyState
            icon="document-text-outline"
            title={`Belum ada postingan soal "${trimmedQuery}"`}
            subtitle="Coba kata kunci lain, atau pindah ke tab Orang."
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
            placeholder="Cari orang, topik, atau postingan"
            placeholderTextColor={colors.textSecondary}
            style={styles.searchInput}
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel="Kata kunci pencarian"
          />
          {query.length > 0 ? (
            <Pressable
              onPress={() => setQuery("")}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Hapus pencarian"
            >
              <Ionicons name="close" size={18} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {isSearching ? (
        <View style={styles.tabs}>
          <Pressable
            style={styles.tab}
            onPress={() => setTab("people")}
            accessibilityRole="tab"
            accessibilityLabel="Orang"
            accessibilityState={{ selected: tab === "people" }}
          >
            <Text style={[styles.tabText, tab === "people" && styles.tabTextActive]}>Orang</Text>
            {tab === "people" ? <View style={styles.tabIndicator} /> : null}
          </Pressable>
          <Pressable
            style={styles.tab}
            onPress={() => setTab("posts")}
            accessibilityRole="tab"
            accessibilityLabel="Postingan"
            accessibilityState={{ selected: tab === "posts" }}
          >
            <Text style={[styles.tabText, tab === "posts" && styles.tabTextActive]}>Postingan</Text>
            {tab === "posts" ? <View style={styles.tabIndicator} /> : null}
          </Pressable>
        </View>
      ) : null}

      {trimmedQuery.length === 1 ? (
        <EmptyState
          icon="search-outline"
          title="Cari di Devora"
          subtitle="Ketik minimal dua huruf. Bisa nama orang, @username, atau kata kunci postingan."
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
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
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
    height: 2,
    width: 44,
    backgroundColor: colors.blue,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  loading: {
    paddingVertical: 40,
    alignItems: "center",
  },
});
