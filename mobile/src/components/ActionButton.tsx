import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text } from "react-native";

import { colors } from "../constants/theme";
import { formatCount } from "../../utils/format";

type ActionButtonProps = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  count?: number;
  color?: string;
  onPress?: () => void;
  disabled?: boolean;
};

const ActionButton = ({
  icon,
  label,
  count,
  color = colors.textSecondary,
  onPress,
  disabled,
}: ActionButtonProps) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    accessibilityRole="button"
    accessibilityLabel={label}
    hitSlop={8}
    style={({ pressed }) => [styles.button, pressed && styles.pressed]}
  >
    <Ionicons name={icon} size={18} color={color} />
    {typeof count === "number" && count > 0 ? (
      <Text style={[styles.count, { color }]}>{formatCount(count)}</Text>
    ) : null}
  </Pressable>
);

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 32,
    minWidth: 32,
  },
  pressed: {
    opacity: 0.7,
  },
  count: {
    fontSize: 13,
  },
});

export default ActionButton;
