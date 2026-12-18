import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";

import Avatar from "../components/Avatar";
import { colors } from "../constants/theme";
import { useCreatePost } from "../../hooks/useCreatePost";
import { useCurrentUser } from "../../hooks/useCurrentUser";

const MAX_LENGTH = 280;
const RING_SIZE = 28;
const RING_RADIUS = 11;
const CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export default function ComposeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { currentUser } = useCurrentUser();
  const {
    content,
    setContent,
    selectedImage,
    isCreating,
    isSuccess,
    pickImageFromGallery,
    takePhoto,
    removeImage,
    createPost,
  } = useCreatePost();

  useEffect(() => {
    if (isSuccess) {
      router.back();
    }
  }, [isSuccess, router]);

  const remaining = MAX_LENGTH - content.length;
  const progress = Math.min(content.length / MAX_LENGTH, 1);
  const canPost = Boolean(content.trim() || selectedImage) && !isCreating;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}
          >
            <Text style={styles.cancelText}>Batal</Text>
          </Pressable>

          <Pressable
            onPress={createPost}
            disabled={!canPost}
            accessibilityRole="button"
            accessibilityLabel="Kirim postingan"
            style={({ pressed }) => [
              styles.postButton,
              !canPost && styles.postButtonDisabled,
              pressed && canPost && styles.postButtonPressed,
            ]}
          >
            {isCreating ? (
              <ActivityIndicator size="small" color={colors.onAccent} />
            ) : (
              <Text style={[styles.postText, !canPost && styles.postTextDisabled]}>Posting</Text>
            )}
          </Pressable>
        </View>
      </View>

      <View style={styles.body}>
        <Avatar user={currentUser} size={40} />

        <View style={styles.editor}>
          <TextInput
            value={content}
            onChangeText={setContent}
            placeholder="Lagi ngerjain apa?"
            placeholderTextColor={colors.textSecondary}
            style={styles.input}
            multiline
            autoFocus
            maxLength={MAX_LENGTH}
            textAlignVertical="top"
            accessibilityLabel="Isi postingan"
          />

          <View style={styles.replyRow}>
            <Ionicons name="globe-outline" size={14} color={colors.textSecondary} />
            <Text style={styles.replyText}>Siapa saja bisa membalas</Text>
          </View>

          {selectedImage ? (
            <View style={styles.imageWrap}>
              <Image
                source={{ uri: selectedImage }}
                style={styles.image}
                contentFit="cover"
                transition={120}
              />
              <Pressable
                onPress={removeImage}
                accessibilityRole="button"
                accessibilityLabel="Hapus gambar"
                style={styles.removeImage}
              >
                <Ionicons name="close" size={16} color={colors.white} />
              </Pressable>
            </View>
          ) : null}

          <View style={styles.divider} />

          <View style={styles.toolbar}>
            <View style={styles.tools}>
              <Pressable
                onPress={pickImageFromGallery}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Tambah foto"
                style={({ pressed }) => [styles.toolButton, pressed && styles.toolPressed]}
              >
                <Ionicons name="image-outline" size={22} color={colors.text} />
              </Pressable>
              <Pressable
                onPress={takePhoto}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Ambil foto"
                style={({ pressed }) => [styles.toolButton, pressed && styles.toolPressed]}
              >
                <Ionicons name="camera-outline" size={22} color={colors.text} />
              </Pressable>
            </View>

            {content.length > 0 ? (
              <View style={styles.counter}>
                {remaining <= 20 ? (
                  <Text style={[styles.counterText, remaining <= 0 && styles.counterDanger]}>
                    {remaining}
                  </Text>
                ) : null}
                <Svg width={RING_SIZE} height={RING_SIZE}>
                  <Circle
                    cx={RING_SIZE / 2}
                    cy={RING_SIZE / 2}
                    r={RING_RADIUS}
                    stroke={colors.border}
                    strokeWidth={2}
                    fill="none"
                  />
                  <Circle
                    cx={RING_SIZE / 2}
                    cy={RING_SIZE / 2}
                    r={RING_RADIUS}
                    stroke={remaining <= 0 ? colors.danger : colors.textSecondary}
                    strokeWidth={2}
                    fill="none"
                    strokeDasharray={`${progress * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
                    strokeLinecap="round"
                    transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
                  />
                </Svg>
              </View>
            ) : null}
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  headerRow: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  cancel: {
    paddingVertical: 8,
    paddingRight: 12,
  },
  cancelText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "600",
  },
  pressed: {
    opacity: 0.7,
  },
  postButton: {
    backgroundColor: colors.blue,
    borderRadius: 10,
    paddingHorizontal: 16,
    height: 34,
    minWidth: 68,
    alignItems: "center",
    justifyContent: "center",
  },
  postButtonDisabled: {
    backgroundColor: colors.surfaceElevated,
  },
  postButtonPressed: {
    backgroundColor: colors.bluePressed,
  },
  postText: {
    color: colors.onAccent,
    fontSize: 14,
    fontWeight: "700",
  },
  postTextDisabled: {
    color: colors.textMuted,
  },
  body: {
    flex: 1,
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingTop: 14,
    gap: 12,
  },
  editor: {
    flex: 1,
  },
  input: {
    color: colors.text,
    fontSize: 20,
    lineHeight: 27,
    minHeight: 120,
    paddingTop: 0,
  },
  replyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 12,
  },
  replyText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  imageWrap: {
    marginBottom: 12,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  image: {
    width: "100%",
    aspectRatio: 16 / 9,
    backgroundColor: colors.surfaceElevated,
  },
  removeImage: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "rgba(0,0,0,0.7)",
    alignItems: "center",
    justifyContent: "center",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  toolbar: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  tools: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginLeft: -8,
  },
  toolButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  toolPressed: {
    backgroundColor: colors.blueSoft,
  },
  counter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  counterText: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  counterDanger: {
    color: colors.danger,
  },
});
