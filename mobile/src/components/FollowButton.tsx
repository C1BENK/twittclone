import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";

import { colors, radii } from "../constants/theme";

type FollowButtonProps = {
  isFollowing: boolean;
  onPress: () => void;
  loading?: boolean;
  compact?: boolean;
};

const FollowButton = ({
  isFollowing,
  onPress,
  loading,
  compact = false,
}: FollowButtonProps) => (
  <Pressable
    onPress={onPress}
    disabled={loading}
    accessibilityRole="button"
    accessibilityLabel={isFollowing ? "Unfollow" : "Follow"}
    style={({ pressed }) => [
      styles.button,
      compact ? styles.compact : styles.regular,
      isFollowing ? styles.following : styles.follow,
      pressed && styles.pressed,
    ]}
  >
    {loading ? (
      <ActivityIndicator size="small" color={isFollowing ? colors.text : colors.black} />
    ) : (
      <Text
        style={[
          styles.label,
          isFollowing ? styles.followingLabel : styles.followLabel,
          compact && styles.compactLabel,
        ]}
      >
        {isFollowing ? "Following" : "Follow"}
      </Text>
    )}
  </Pressable>
);

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.full,
    borderWidth: 1,
  },
  regular: {
    minWidth: 104,
    height: 34,
    paddingHorizontal: 16,
  },
  compact: {
    minWidth: 76,
    height: 30,
    paddingHorizontal: 12,
  },
  follow: {
    backgroundColor: colors.text,
    borderColor: colors.text,
  },
  following: {
    backgroundColor: "transparent",
    borderColor: colors.border,
  },
  pressed: {
    opacity: 0.8,
  },
  label: {
    fontSize: 15,
    fontWeight: "700",
  },
  followLabel: {
    color: colors.black,
  },
  followingLabel: {
    color: colors.text,
  },
  compactLabel: {
    fontSize: 13,
  },
});

export default FollowButton;
