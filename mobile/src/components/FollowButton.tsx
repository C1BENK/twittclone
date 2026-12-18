import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";

import { colors, radii } from "../constants/theme";

type FollowButtonProps = {
  isFollowing: boolean;
  requested?: boolean;
  onPress: () => void;
  loading?: boolean;
  compact?: boolean;
};

const FollowButton = ({
  isFollowing,
  requested = false,
  onPress,
  loading,
  compact = false,
}: FollowButtonProps) => {
  const label = requested ? "Diminta" : isFollowing ? "Mengikuti" : "Ikuti";
  const outlined = isFollowing || requested;

  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      accessibilityLabel={
        requested ? "Batalkan permintaan mengikuti" : isFollowing ? "Berhenti mengikuti" : "Ikuti"
      }
      accessibilityState={{ disabled: loading, busy: loading }}
      style={({ pressed }) => [
        styles.button,
        compact ? styles.compact : styles.regular,
        outlined ? styles.following : styles.follow,
        pressed && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={outlined ? colors.text : colors.onAccent} />
      ) : (
        <Text
          style={[
            styles.label,
            outlined ? styles.followingLabel : styles.followLabel,
            compact && styles.compactLabel,
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.md,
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
    color: colors.onAccent,
  },
  followingLabel: {
    color: colors.text,
  },
  compactLabel: {
    fontSize: 13,
  },
});

export default FollowButton;
