import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import TechIcon from "../components/TechIcon";
import { TOPICS } from "../constants/devora";
import { colors, radii } from "../constants/theme";
import { useCreateThread } from "../../hooks/useForum";
import { showAlert } from "../../utils/alert";

export default function NewThreadScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const createThread = useCreateThread();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState("general");
  const [tags, setTags] = useState("");

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/forum");
    }
  };

  const canSubmit =
    title.trim().length >= 5 && body.trim().length >= 5 && !createThread.isPending;

  const handleSubmit = async () => {
    if (title.trim().length < 5) {
      showAlert("Judul terlalu pendek", "Judul diskusi minimal 5 karakter.");
      return;
    }

    if (body.trim().length < 5) {
      showAlert("Isi terlalu pendek", "Tuliskan pertanyaan atau bahasan minimal 5 karakter.");
      return;
    }

    try {
      const thread = await createThread.mutateAsync({
        title: title.trim(),
        body: body.trim(),
        category,
        tags: tags.trim(),
      });
      router.replace(`/forum/${thread._id}`);
    } catch {
      // The hook already shows the error alert.
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <View style={styles.headerRow}>
          <Pressable
            onPress={goBack}
            accessibilityRole="button"
            accessibilityLabel="Tutup"
            style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
          >
            <Ionicons name="close" size={22} color={colors.text} />
          </Pressable>
          <Text style={styles.title}>Buat diskusi</Text>
          <Pressable
            onPress={handleSubmit}
            disabled={!canSubmit}
            accessibilityRole="button"
            accessibilityLabel="Posting diskusi"
            style={({ pressed }) => [
              styles.postButton,
              !canSubmit && styles.postButtonDisabled,
              pressed && styles.pressed,
            ]}
          >
            {createThread.isPending ? (
              <ActivityIndicator size="small" color={colors.onAccent} />
            ) : (
              <Text style={styles.postButtonText}>Posting</Text>
            )}
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.label}>Judul</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="mis. Bagaimana cara mengatur state global di React?"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          maxLength={140}
        />
        <Text style={styles.counter}>{title.length}/140</Text>

        <Text style={styles.label}>Kategori</Text>
        <View style={styles.categoryGrid}>
          {TOPICS.map((item) => {
            const active = category === item.value;

            return (
              <Pressable
                key={item.value}
                onPress={() => setCategory(item.value)}
                accessibilityRole="button"
                accessibilityLabel={`Kategori ${item.label}`}
                accessibilityState={{ selected: active }}
                style={[
                  styles.categoryChip,
                  active && { borderColor: item.color, backgroundColor: `${item.color}1a` },
                ]}
              >
                <TechIcon tech={item.tech} size={15} color={active ? item.color : colors.textSecondary} />
                <Text style={[styles.categoryText, active && { color: colors.text }]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.label}>Isi diskusi</Text>
        <TextInput
          value={body}
          onChangeText={setBody}
          placeholder="Ceritakan masalahmu, kode yang sudah dicoba, atau insight yang ingin dibagikan..."
          placeholderTextColor={colors.textMuted}
          style={[styles.input, styles.bodyInput]}
          multiline
          maxLength={5000}
          textAlignVertical="top"
        />
        <Text style={styles.counter}>{body.length}/5000</Text>

        <Text style={styles.label}>Tag (pisahkan dengan koma)</Text>
        <TextInput
          value={tags}
          onChangeText={setTags}
          placeholder="react, state-management, hooks"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          autoCapitalize="none"
          maxLength={140}
        />

        <Text style={styles.hint}>
          Diskusi yang jelas dan spesifik lebih cepat mendapat jawaban dari programmer lain.
        </Text>
      </ScrollView>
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
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: -8,
  },
  title: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "800",
  },
  postButton: {
    backgroundColor: colors.blue,
    borderRadius: 10,
    height: 32,
    minWidth: 78,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  postButtonDisabled: {
    opacity: 0.4,
  },
  postButtonText: {
    color: colors.onAccent,
    fontSize: 14,
    fontWeight: "700",
  },
  content: {
    padding: 16,
    gap: 6,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 10,
  },
  input: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    fontSize: 15,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  bodyInput: {
    minHeight: 180,
    lineHeight: 21,
  },
  counter: {
    color: colors.textMuted,
    fontSize: 11,
    textAlign: "right",
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  categoryChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  categoryText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: "700",
  },
  hint: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 16,
  },
  pressed: {
    opacity: 0.75,
  },
});
