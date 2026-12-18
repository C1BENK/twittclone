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
  requested?: boolean;
  followLoading?: boolean;
  showFollow?: boolean;
};

const UserRow = ({
  user,
  onPress,
  onFollow,
  isFollowing = false,
  requested = false,
  followLoading,
  showFollow = true,
}: UserRowProps) => (
  // The row itself is a plain View: FollowButton renders its own Pressable,
  // and a Pressable inside a Pressable becomes an invalid nested <button>
  // on react-native-web. Only the avatar/name area is pressable.
  <View style={styles.row}>
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Buka profil ${getDisplayName(user)}`}
      style={({ pressed }) => [styles.main, pressed && styles.mainPressed]}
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
    </Pressable>

    {showFollow && onFollow ? (
      <View style={styles.follow}>
        <FollowButtonComponent
          isFollowing={isFollowing}
          requested={requested}
          onPress={onFollow}
          loading={followLoading}
          compact
        />
      </View>
    ) : null}
  </View>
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
  main: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minWidth: 0,
  },
  mainPressed: {
    opacity: 0.7,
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
