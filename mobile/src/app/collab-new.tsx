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

import { colors, radii } from "../constants/theme";
import { useCreateCollab } from "../../hooks/useCollab";
import { showAlert } from "../../utils/alert";

export default function NewCollabScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const createCollab = useCreateCollab();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [rolesNeeded, setRolesNeeded] = useState("");
  const [skills, setSkills] = useState("");
  const [projectUrl, setProjectUrl] = useState("");

  const canSubmit =
    title.trim().length >= 3 &&
    description.trim().length >= 5 &&
    !createCollab.isPending;

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/collab");
    }
  };

  const handleSubmit = async () => {
    if (title.trim().length < 3) {
      showAlert("Judul terlalu pendek", "Judul proyek minimal 3 karakter.");
      return;
    }

    if (description.trim().length < 5) {
      showAlert("Deskripsi terlalu pendek", "Jelaskan proyekmu minimal 5 karakter.");
      return;
    }

    try {
      await createCollab.mutateAsync({
        title: title.trim(),
        description: description.trim(),
        rolesNeeded: rolesNeeded.trim(),
        skills: skills.trim(),
        projectUrl: projectUrl.trim(),
      });
      goBack();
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
          <Text style={styles.title}>Cari partner</Text>
          <Pressable
            onPress={handleSubmit}
            disabled={!canSubmit}
            accessibilityRole="button"
            accessibilityLabel="Posting proyek kolaborasi"
            style={({ pressed }) => [
              styles.postButton,
              !canSubmit && styles.postButtonDisabled,
              pressed && styles.pressed,
            ]}
          >
            {createCollab.isPending ? (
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
        <Text style={styles.label}>Judul proyek</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="mis. Open source dashboard analitik untuk UMKM"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          maxLength={100}
        />

        <Text style={styles.label}>Deskripsi</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Ceritakan ide, progres, dan kebutuhan proyekmu..."
          placeholderTextColor={colors.textMuted}
          style={[styles.input, styles.textArea]}
          multiline
          maxLength={800}
          textAlignVertical="top"
        />
        <Text style={styles.counter}>{description.length}/800</Text>

        <Text style={styles.label}>Peran yang dibutuhkan (pisahkan dengan koma)</Text>
        <TextInput
          value={rolesNeeded}
          onChangeText={setRolesNeeded}
          placeholder="Frontend Developer, UI Designer, Backend Developer"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          maxLength={200}
        />

        <Text style={styles.label}>Skill yang dicari (pisahkan dengan koma)</Text>
        <TextInput
          value={skills}
          onChangeText={setSkills}
          placeholder="react, typescript, nodejs, mongodb"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          autoCapitalize="none"
          maxLength={200}
        />

        <Text style={styles.label}>Link proyek (opsional)</Text>
        <TextInput
          value={projectUrl}
          onChangeText={setProjectUrl}
          placeholder="https://github.com/username/proyek"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          maxLength={200}
        />

        <Text style={styles.hint}>
          Developer lain bisa menekan tombol {"Tertarik"} untuk menunjukkan minat berkolaborasi. Kamu
          bisa menutup lowongan kapan saja jika partner sudah ditemukan.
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
  textArea: {
    minHeight: 120,
    lineHeight: 21,
  },
  counter: {
    color: colors.textMuted,
    fontSize: 11,
    textAlign: "right",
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
