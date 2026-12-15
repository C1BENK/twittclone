import { Ionicons } from "@expo/vector-icons";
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

import EmptyState from "../../components/EmptyState";
import NotificationItem from "../../components/NotificationItem";
import { colors } from "../../constants/theme";
import { useFollowRequestActions } from "../../../hooks/useFollow";
import { useNotifications } from "../../../hooks/useNotification";

export default function NotificationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    notifications,
    unreadCount,
    isLoading,
    isRefetching,
    isFetchingNextPage,
    hasNextPage,
    refetch,
    fetchNextPage,
    deleteNotification,
    markAllAsRead,
    isMarkingAllRead,
  } = useNotifications();
  const { acceptRequest, declineRequest } = useFollowRequestActions();

  const openNotification = (notification: (typeof notifications)[number]) => {
    if (notification.post?._id) {
      router.push(`/post/${notification.post._id}`);
      return;
    }

    router.push(`/profile/${notification.from.username}`);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Notifications</Text>
        <Pressable
          onPress={() => markAllAsRead()}
          disabled={unreadCount === 0 || isMarkingAllRead}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Mark all notifications as read"
          style={({ pressed }) => [
            styles.headerButton,
            (unreadCount === 0 || isMarkingAllRead) && styles.headerButtonDisabled,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="checkmark-done-outline" size={22} color={colors.text} />
        </Pressable>
      </View>

      <FlatList
        data={notifications}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <NotificationItem
            notification={item}
            onPress={() => openNotification(item)}
            onDelete={() => deleteNotification(item._id)}
            onAcceptRequest={() => acceptRequest(item.from._id)}
            onDeclineRequest={() => declineRequest(item.from._id)}
          />
        )}
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.loading}>
              <ActivityIndicator color={colors.blue} />
            </View>
          ) : (
            <EmptyState
              icon="notifications-outline"
              title="Nothing to see here — yet"
              subtitle="Likes, replies, and follows will show up here."
            />
          )
        }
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
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "800",
  },
  headerButton: {
    width: 36,
    height: 36,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  headerButtonDisabled: {
    opacity: 0.35,
  },
  pressed: {
    backgroundColor: colors.surfaceElevated,
  },
  loading: {
    paddingVertical: 48,
    alignItems: "center",
  },
  footerLoader: {
    paddingVertical: 20,
  },
});
