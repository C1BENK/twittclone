import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radii } from "../constants/theme";

type EmptyStateProps = {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
};

const EmptyState = ({
  icon = "chatbubble-outline",
  title,
  subtitle,
  actionLabel,
  onAction,
}: EmptyStateProps) => (
  <View style={styles.container}>
    <View style={styles.iconWrap}>
      <Ionicons name={icon} size={22} color={colors.textSecondary} />
    </View>
    <Text style={styles.title}>{title}</Text>
    {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    {actionLabel && onAction ? (
      <Pressable
        onPress={onAction}
        accessibilityRole="button"
        accessibilityLabel={actionLabel}
        style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}
      >
        <Text style={styles.actionText}>{actionLabel}</Text>
      </Pressable>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  container: {
    alignItems: "flex-start",
    paddingHorizontal: 24,
    paddingVertical: 40,
    gap: 8,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  title: {
    color: colors.text,
    fontSize: 19,
    fontWeight: "700",
    lineHeight: 25,
    letterSpacing: -0.2,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  action: {
    marginTop: 8,
    height: 38,
    paddingHorizontal: 16,
    borderRadius: radii.md,
    backgroundColor: colors.blue,
    alignItems: "center",
    justifyContent: "center",
  },
  actionPressed: {
    backgroundColor: colors.bluePressed,
  },
  actionText: {
    color: colors.onAccent,
    fontSize: 14,
    fontWeight: "700",
  },
});

export default EmptyState;
