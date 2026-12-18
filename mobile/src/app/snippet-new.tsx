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
import { CODE_LANGUAGES } from "../constants/devora";
import { colors, radii } from "../constants/theme";
import { useCreateSnippet } from "../../hooks/useSnippets";
import { showAlert } from "../../utils/alert";

export default function NewSnippetScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const createSnippet = useCreateSnippet();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [language, setLanguage] = useState("javascript");
  const [code, setCode] = useState("");
  const [tags, setTags] = useState("");

  const canSubmit = title.trim().length >= 3 && code.trim().length > 0 && !createSnippet.isPending;

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/rooms");
    }
  };

  const handleSubmit = async () => {
    if (title.trim().length < 3) {
      showAlert("Judul terlalu pendek", "Judul snippet minimal 3 karakter.");
      return;
    }

    if (!code.trim()) {
      showAlert("Kode kosong", "Tulis atau tempel kode yang ingin dibagikan.");
      return;
    }

    try {
      await createSnippet.mutateAsync({
        title: title.trim(),
        description: description.trim(),
        language,
        code: code.trim(),
        tags,
      });
      goBack();
    } catch {
      // The hook surfaces the error.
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
          <Text style={styles.title}>Bagikan snippet</Text>
          <Pressable
            onPress={handleSubmit}
            disabled={!canSubmit}
            accessibilityRole="button"
            accessibilityLabel="Bagikan"
            style={({ pressed }) => [
              styles.shareButton,
              !canSubmit && styles.shareButtonDisabled,
              pressed && styles.pressed,
            ]}
          >
            {createSnippet.isPending ? (
              <ActivityIndicator size="small" color={colors.onAccent} />
            ) : (
              <Text style={styles.shareButtonText}>Bagikan</Text>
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
          placeholder="mis. Debounce hook untuk React"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          maxLength={100}
        />

        <Text style={styles.label}>Deskripsi (opsional)</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Jelaskan singkat kegunaan kode ini"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, styles.descInput]}
          multiline
          maxLength={280}
          textAlignVertical="top"
        />

        <Text style={styles.label}>Bahasa</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.langRow}>
          {CODE_LANGUAGES.map((item) => (
            <Pressable
              key={item}
              onPress={() => setLanguage(item)}
              accessibilityRole="button"
              accessibilityLabel={`Bahasa ${item}`}
              accessibilityState={{ selected: language === item }}
              style={[styles.langChip, language === item && styles.langChipActive]}
            >
              <TechIcon tech={item} size={14} />
              <Text style={[styles.langText, language === item && styles.langTextActive]}>{item}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={styles.label}>Kode</Text>
        <TextInput
          value={code}
          onChangeText={setCode}
          placeholder="Tempel kode di sini..."
          placeholderTextColor={colors.textMuted}
          style={styles.codeInput}
          multiline
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={8000}
          textAlignVertical="top"
        />
        <Text style={styles.counter}>{code.length}/8000 karakter</Text>

        <Text style={styles.label}>Tag (pisahkan dengan koma)</Text>
        <TextInput
          value={tags}
          onChangeText={setTags}
          placeholder="react, hooks, typescript"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          autoCapitalize="none"
          maxLength={120}
        />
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
  shareButton: {
    backgroundColor: colors.blue,
    borderRadius: 10,
    height: 32,
    minWidth: 78,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  shareButtonDisabled: {
    opacity: 0.4,
  },
  shareButtonText: {
    color: colors.onAccent,
    fontSize: 14,
    fontWeight: "700",
  },
  content: {
    padding: 16,
    gap: 8,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 8,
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
  descInput: {
    minHeight: 70,
  },
  langRow: {
    gap: 6,
    paddingVertical: 2,
  },
  langChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  langChipActive: {
    borderColor: colors.blue,
    backgroundColor: colors.blueSoft,
  },
  langText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
  },
  langTextActive: {
    color: colors.text,
  },
  codeInput: {
    minHeight: 200,
    backgroundColor: colors.codeBg,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.codeBorder,
    color: colors.codeText,
    fontFamily: "monospace",
    fontSize: 13,
    lineHeight: 19,
    padding: 12,
  },
  counter: {
    color: colors.textMuted,
    fontSize: 11,
    textAlign: "right",
  },
  pressed: {
    opacity: 0.75,
  },
});
