import { useState } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { Image } from "expo-image";

import { avatarColors, colors } from "../constants/theme";
import { getInitials } from "../../utils/format";
import type { User } from "../../utils/types";

type AvatarProps = {
  user?: Partial<User> | null;
  uri?: string;
  size?: number;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

const getColor = (seed?: string) => {
  const value = seed || "x";
  const index = value.split("").reduce((total, char) => total + char.charCodeAt(0), 0);

  return avatarColors[index % avatarColors.length];
};

const Avatar = ({ user, uri, size = 40, onPress, style }: AvatarProps) => {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const imageUri = uri ?? user?.profilePicture ?? "";
  const backgroundColor = getColor(user?.username || user?.firstName);
  const failed = Boolean(imageUri) && failedUri === imageUri;

  const content =
    imageUri && !failed ? (
      <Image
        source={{ uri: imageUri }}
        style={{ width: size, height: size, borderRadius: size / 2 }}
        contentFit="cover"
        transition={150}
        onError={() => setFailedUri(imageUri)}
      />
    ) : (
      <View
        style={[
          styles.fallback,
          { width: size, height: size, borderRadius: size / 2, backgroundColor },
        ]}
      >
        <Text style={[styles.initials, { fontSize: size * 0.38 }]}>{getInitials(user)}</Text>
      </View>
    );

  if (!onPress) {
    return <View style={style}>{content}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Buka profil ${user?.username || "pengguna"}`}
      hitSlop={4}
      style={style}
    >
      {content}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  fallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  initials: {
    color: colors.white,
    fontWeight: "700",
  },
});

export default Avatar;
