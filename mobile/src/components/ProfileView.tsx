import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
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

import Avatar from "./Avatar";
import EmptyState from "./EmptyState";
import ConfirmDialog from "./ConfirmDialog";
import FollowButton from "./FollowButton";
import PostCard from "./PostCard";
import VerifiedBadge from "./VerifiedBadge";
import { colors } from "../constants/theme";
import { useCurrentUser } from "../../hooks/useCurrentUser";
import { useFollow } from "../../hooks/useFollow";
import { usePosts } from "../../hooks/usePost";
import { useSignOut } from "../../hooks/useSignOut";
import { useUserProfile } from "../../hooks/useUserProfile";
import { formatCount, formatJoinedDate, getDisplayName } from "../../utils/format";

type ProfileViewProps = {
  username: string;
};

const ProfileView = ({ username }: ProfileViewProps) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { currentUser } = useCurrentUser();
  const { user, isLoading, error, refetch: refetchProfile } = useUserProfile(username);
  const postsState = usePosts(username);
  const followMutation = useFollow(username);
  const { handleSignOut, isConfirmOpen, cancelSignOut, confirmSignOut } = useSignOut();

  const isOwnProfile = currentUser?._id === user?._id;
  const isLockedProfile = Boolean(user?.isPrivate && !isOwnProfile && !user?.isFollowing);
  const displayName = getDisplayName(user);

  const openPost = (postId: string) => router.push(`/post/${postId}`);
  const openLink = (url?: string) => {
    if (!url) return;
    Linking.openURL(url).catch(() => {});
  };

  const refresh = async () => {
    await Promise.all([refetchProfile(), postsState.refetch()]);
  };

  const topBar = (
    <View style={[styles.topBar, { paddingTop: insets.top }]}>
      <View style={styles.topBarRow}>
        {isOwnProfile ? (
          <View style={styles.topBarSpacer} />
        ) : (
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={({ pressed }) => [styles.topBarButton, pressed && styles.pressed]}
          >
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </Pressable>
        )}

        <View style={styles.topBarTitle}>
          <Text style={styles.topBarName} numberOfLines={1}>
            {user ? displayName : "Profile"}
          </Text>
          {user ? (
            <Text style={styles.topBarSubtitle}>
              {formatCount(user.postsCount ?? postsState.posts.length)} posts
            </Text>
          ) : null}
        </View>

        {isOwnProfile ? (
          <Pressable
            onPress={handleSignOut}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Log out"
            style={({ pressed }) => [styles.topBarButton, pressed && styles.pressed]}
          >
            <Ionicons name="log-out-outline" size={22} color={colors.text} />
          </Pressable>
        ) : (
          <View style={styles.topBarSpacer} />
        )}
      </View>
    </View>
  );

  if (isLoading && !user) {
    return (
      <View style={styles.container}>
        {topBar}
        <View style={styles.centered}>
          <ActivityIndicator color={colors.blue} />
        </View>
      </View>
    );
  }

  if (error || !user) {
    return (
      <View style={styles.container}>
        {topBar}
        <EmptyState
          icon="alert-circle-outline"
          title="This account doesn't exist"
          subtitle="Try searching for another account."
        />
      </View>
    );
  }

  const header = (
    <View>
      <View style={styles.banner}>
        {user.bannerImage ? (
          <Image source={{ uri: user.bannerImage }} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : (
          <LinearGradient
            colors={["#1d9bf0", "#5b2bd9", "#16181c"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        )}
      </View>

      <View style={styles.profileBody}>
        <View style={styles.avatarRow}>
          <View style={styles.avatarRing}>
            <Avatar user={user} size={78} />
          </View>

          <View style={styles.profileActions}>
            {isOwnProfile ? (
              <Pressable
                onPress={() => router.push("/edit-profile")}
                style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}
              >
                <Text style={styles.editButtonText}>Edit profile</Text>
              </Pressable>
            ) : (
              <FollowButton
                isFollowing={Boolean(user.isFollowing)}
                requested={Boolean(user.hasRequested)}
                onPress={() => followMutation.mutate(user._id)}
                loading={followMutation.isPending}
              />
            )}
          </View>
        </View>

        <View style={styles.identity}>
          <View style={styles.nameRow}>
            <Text style={styles.name}>{displayName}</Text>
            {user.verified ? <VerifiedBadge size={18} /> : null}
            {user.founder ? (
              <View style={styles.founderPill}>
                <Text style={styles.founderText}>Founder</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.username}>@{user.username}</Text>
          {user.headline ? <Text style={styles.headline}>{user.headline}</Text> : null}
        </View>

        {user.openToCollaborate ? (
          <View style={styles.collabBadge}>
            <Ionicons name="git-network-outline" size={13} color={colors.repost} />
            <Text style={styles.collabBadgeText}>Open to collaborate</Text>
          </View>
        ) : null}

        {user.bio ? <Text style={styles.bio}>{user.bio}</Text> : null}

        {user.skills && user.skills.length > 0 ? (
          <View style={styles.skillsRow}>
            {user.skills.map((skill) => (
              <View key={skill} style={styles.skillChip}>
                <Text style={styles.skillText}>{skill}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.metaRow}>
          {user.location ? (
            <View style={styles.metaItem}>
              <Ionicons name="location-outline" size={16} color={colors.textSecondary} />
              <Text style={styles.metaText}>{user.location}</Text>
            </View>
          ) : null}
          <View style={styles.metaItem}>
            <Ionicons name="calendar-outline" size={16} color={colors.textSecondary} />
            <Text style={styles.metaText}>Joined {formatJoinedDate(user.createdAt)}</Text>
          </View>
        </View>

        {user.githubUrl || user.websiteUrl ? (
          <View style={styles.linksRow}>
            {user.githubUrl ? (
              <Pressable
                onPress={() => openLink(user.githubUrl)}
                accessibilityRole="link"
                accessibilityLabel="GitHub profile"
                style={({ pressed }) => [styles.linkChip, pressed && styles.pressed]}
              >
                <Ionicons name="logo-github" size={15} color={colors.blue} />
                <Text style={styles.linkText} numberOfLines={1}>
                  {user.githubUrl.replace(/^https?:\/\/(www\.)?github\.com\//i, "@")}
                </Text>
              </Pressable>
            ) : null}
            {user.websiteUrl ? (
              <Pressable
                onPress={() => openLink(user.websiteUrl)}
                accessibilityRole="link"
                accessibilityLabel="Portfolio website"
                style={({ pressed }) => [styles.linkChip, pressed && styles.pressed]}
              >
                <Ionicons name="link-outline" size={15} color={colors.blue} />
                <Text style={styles.linkText} numberOfLines={1}>
                  {user.websiteUrl.replace(/^https?:\/\//i, "")}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        <View style={styles.countsRow}>
          <Text style={styles.countText}>
            <Text style={styles.countNumber}>{formatCount(user.followingCount)}</Text> Following
          </Text>
          <Text style={styles.countText}>
            <Text style={styles.countNumber}>{formatCount(user.followersCount)}</Text> Followers
          </Text>
        </View>

        <View style={styles.tabs}>
          <View style={styles.tabActive}>
            <Text style={styles.tabActiveText}>Posts</Text>
            <View style={styles.tabIndicator} />
          </View>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {topBar}
      <FlatList
        data={isLockedProfile ? [] : postsState.posts}
        keyExtractor={(item) => item._id}
        ListHeaderComponent={header}
        renderItem={({ item }) => (
          <PostCard
            post={item}
            onPress={() => openPost(item._id)}
            onAvatarPress={() => router.push(`/profile/${item.user.username}`)}
            onLike={() => postsState.toggleLike(item._id)}
            onReply={() => openPost(item._id)}
            onDelete={
              item.user._id === currentUser?._id
                ? () => postsState.deletePost(item._id)
                : undefined
            }
          />
        )}
        ListEmptyComponent={
          isLockedProfile ? (
            <EmptyState
              icon="lock-closed-outline"
              title="Akun ini privat"
              subtitle={`Hanya pengikut @${user.username} yang dapat melihat postingannya.`}
            />
          ) : postsState.isLoading ? undefined : (
            <EmptyState
              icon="document-text-outline"
              title={isOwnProfile ? "You haven't posted yet" : "No posts yet"}
              subtitle={
                isOwnProfile
                  ? "When you post, it will show up here."
                  : `When @${user.username} posts, it will show up here.`
              }
            />
          )
        }
        ListFooterComponent={
          postsState.isFetchingNextPage ? (
            <ActivityIndicator color={colors.blue} style={styles.footerLoader} />
          ) : undefined
        }
        refreshControl={
          <RefreshControl
            refreshing={postsState.isRefetching}
            onRefresh={refresh}
            tintColor={colors.text}
          />
        }
        onEndReached={() => {
          if (postsState.hasNextPage) postsState.fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        contentContainerStyle={{ paddingBottom: 24 }}
      />

      <ConfirmDialog
        visible={isConfirmOpen}
        title="Log out of Devora?"
        message="You can always log back in at any time."
        confirmLabel="Log out"
        cancelLabel="Cancel"
        destructive
        onCancel={cancelSignOut}
        onConfirm={confirmSignOut}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    backgroundColor: "rgba(0,0,0,0.92)",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  topBarRow: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
  },
  topBarButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
  },
  topBarSpacer: {
    width: 44,
  },
  topBarTitle: {
    flex: 1,
    paddingHorizontal: 8,
  },
  topBarName: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "800",
  },
  topBarSubtitle: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  founderPill: {
    backgroundColor: colors.blue,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: 2,
    alignSelf: "center",
  },
  founderText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  banner: {
    height: 124,
    backgroundColor: colors.surfaceElevated,
    overflow: "hidden",
  },
  profileBody: {
    paddingHorizontal: 16,
    paddingBottom: 4,
  },
  avatarRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginTop: -40,
  },
  avatarRing: {
    borderWidth: 4,
    borderColor: colors.background,
    borderRadius: 999,
  },
  profileActions: {
    paddingBottom: 6,
  },
  editButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 18,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  editButtonText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700",
  },
  identity: {
    marginTop: 10,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  name: {
    color: colors.text,
    fontSize: 21,
    fontWeight: "800",
    flexShrink: 1,
  },
  username: {
    color: colors.textSecondary,
    fontSize: 15,
    marginTop: 1,
  },
  headline: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600",
    marginTop: 4,
  },
  collabBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(0,186,124,0.12)",
    borderWidth: 1,
    borderColor: "rgba(0,186,124,0.4)",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 10,
  },
  collabBadgeText: {
    color: colors.repost,
    fontSize: 12,
    fontWeight: "700",
  },
  skillsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 10,
  },
  skillChip: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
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
  linksRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },
  linkChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.blueSoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    maxWidth: "100%",
  },
  linkText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: "600",
    flexShrink: 1,
  },
  bio: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 20,
    marginTop: 12,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
    marginTop: 12,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  countsRow: {
    flexDirection: "row",
    gap: 18,
    marginTop: 12,
  },
  countText: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  countNumber: {
    color: colors.text,
    fontWeight: "700",
  },
  tabs: {
    flexDirection: "row",
    marginTop: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  tabActive: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 12,
  },
  tabActiveText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700",
    paddingBottom: 12,
  },
  tabIndicator: {
    height: 3,
    width: 56,
    borderRadius: 999,
    backgroundColor: colors.blue,
  },
  footerLoader: {
    paddingVertical: 20,
  },
  pressed: {
    backgroundColor: colors.surfaceElevated,
  },
});

export default ProfileView;
