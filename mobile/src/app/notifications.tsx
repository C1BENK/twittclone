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

import EmptyState from "../components/EmptyState";
import NotificationItem from "../components/NotificationItem";
import { colors, radii } from "../constants/theme";
import { useFollowRequestActions } from "../../hooks/useFollow";
import { useNotifications } from "../../hooks/useNotification";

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
    error,
    refetch,
    fetchNextPage,
    deleteNotification,
    markAllAsRead,
    isMarkingAllRead,
  } = useNotifications();
  const { acceptRequest, declineRequest } = useFollowRequestActions();

  const openNotification = (notification: (typeof notifications)[number]) => {
    if (notification.thread?._id) {
      router.push(`/forum/${notification.thread._id}`);
      return;
    }

    const roomSlug = notification.roomSlug || notification.room?.slug;

    if (roomSlug) {
      router.push(`/room/${roomSlug}`);
      return;
    }

    if (notification.post?._id) {
      router.push(`/post/${notification.post._id}`);
      return;
    }

    router.push(`/profile/${notification.from.username}`);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.headerTitle}>Notifikasi</Text>
          {unreadCount > 0 ? (
            <Text style={styles.headerSubtitle}>{unreadCount} belum dibaca</Text>
          ) : null}
        </View>
        <Pressable
          onPress={() => markAllAsRead()}
          disabled={unreadCount === 0 || isMarkingAllRead}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Tandai semua notifikasi sudah dibaca"
          style={({ pressed }) => [
            styles.headerButton,
            (unreadCount === 0 || isMarkingAllRead) && styles.headerButtonDisabled,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="checkmark-done-outline" size={20} color={colors.text} />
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
              <ActivityIndicator color={colors.text} />
            </View>
          ) : error ? (
            <EmptyState
              icon="cloud-offline-outline"
              title="Notifikasi gagal dimuat"
              subtitle="Periksa koneksi lalu coba muat ulang."
              actionLabel="Coba lagi"
              onAction={() => refetch()}
            />
          ) : (
            <EmptyState
              icon="notifications-outline"
              title="Belum ada notifikasi"
              subtitle="Kalau ada yang menyukai postinganmu, membalas pesanmu, atau mulai mengikuti, kabarnya muncul di sini."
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
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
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
    borderRadius: radii.md,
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
