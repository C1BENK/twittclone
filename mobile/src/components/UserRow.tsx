import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import Avatar from "./Avatar";
import { colors } from "../constants/theme";
import { getDisplayName } from "../../utils/format";
import type { User } from "../../utils/types";
import FollowButtonComponent from "./FollowButton";

type UserRowProps = {
  user: User;
  onPress?: () => void;
  onFollow?: () => void;
  isFollowing?: boolean;
  followLoading?: boolean;
  showFollow?: boolean;
};

const UserRow = ({
  user,
  onPress,
  onFollow,
  isFollowing = false,
  followLoading,
  showFollow = true,
}: UserRowProps) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={`Open ${getDisplayName(user)}`}
    style={({ pressed }) => [styles.row, pressed && styles.pressed]}
  >
    <Avatar user={user} size={44} />

    <View style={styles.body}>
      <View style={styles.nameRow}>
        <Text style={styles.name} numberOfLines={1}>
          {getDisplayName(user)}
        </Text>
        {user.verified ? (
          <Ionicons name="checkmark-circle" size={14} color={colors.blue} />
        ) : null}
      </View>
      <Text style={styles.username}>@{user.username}</Text>
      {user.bio ? (
        <Text style={styles.bio} numberOfLines={1}>
          {user.bio}
        </Text>
      ) : null}
    </View>

    {showFollow && onFollow ? (
      <View style={styles.follow}>
        <FollowButtonComponent
          isFollowing={isFollowing}
          onPress={onFollow}
          loading={followLoading}
          compact
        />
      </View>
    ) : null}
  </Pressable>
);

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  pressed: {
    backgroundColor: colors.surfaceElevated,
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  name: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700",
    flexShrink: 1,
  },
  username: {
    color: colors.textSecondary,
    fontSize: 14,
    marginTop: 1,
  },
  bio: {
    color: colors.text,
    fontSize: 14,
    marginTop: 4,
  },
  follow: {
    marginLeft: 8,
  },
});

export default UserRow;
