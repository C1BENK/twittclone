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
import { useCreateRoom } from "../../hooks/useRooms";
import { showAlert } from "../../utils/alert";

export default function NewRoomScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const createRoom = useCreateRoom();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [topic, setTopic] = useState("general");

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/rooms");
    }
  };

  const handleCreate = async () => {
    if (name.trim().length < 3) {
      showAlert("Nama room terlalu pendek", "Nama room minimal 3 karakter.");
      return;
    }

    try {
      const room = await createRoom.mutateAsync({
        name: name.trim(),
        description: description.trim(),
        topic,
      });
      router.replace(`/room/${room.slug}`);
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
          <Text style={styles.title}>Buat room publik</Text>
          <Pressable
            onPress={handleCreate}
            disabled={createRoom.isPending}
            accessibilityRole="button"
            accessibilityLabel="Buat room"
            style={({ pressed }) => [
              styles.createButton,
              (name.trim().length < 3 || createRoom.isPending) && styles.createButtonDisabled,
              pressed && styles.pressed,
            ]}
          >
            {createRoom.isPending ? (
              <ActivityIndicator size="small" color={colors.onAccent} />
            ) : (
              <Text style={styles.createButtonText}>Buat</Text>
            )}
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.label}>Nama room</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="mis. Laravel Indonesia"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          maxLength={40}
        />

        <Text style={styles.label}>Deskripsi</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Topik apa yang dibahas di room ini?"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, styles.textArea]}
          multiline
          maxLength={160}
          textAlignVertical="top"
        />

        <Text style={styles.label}>Topik</Text>
        <View style={styles.topicGrid}>
          {TOPICS.map((item) => {
            const active = topic === item.value;

            return (
              <Pressable
                key={item.value}
                onPress={() => setTopic(item.value)}
                accessibilityRole="button"
                accessibilityLabel={`Topik ${item.label}`}
                accessibilityState={{ selected: active }}
                style={[
                  styles.topicChip,
                  active && { borderColor: item.color, backgroundColor: `${item.color}1a` },
                ]}
              >
                <TechIcon tech={item.tech} size={16} color={active ? item.color : colors.textSecondary} />
                <Text style={[styles.topicText, active && { color: colors.text }]}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.hint}>
          Semua anggota Devora bisa melihat dan bergabung di room publik. Bagikan kode dengan tombol
          {" "}
          <Text style={styles.codeHint}>{"</>"}</Text> di dalam chat.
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
  createButton: {
    backgroundColor: colors.blue,
    borderRadius: 10,
    height: 32,
    minWidth: 64,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  createButtonDisabled: {
    opacity: 0.4,
  },
  createButtonText: {
    color: colors.onAccent,
    fontSize: 14,
    fontWeight: "700",
  },
  content: {
    padding: 16,
    gap: 10,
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
  textArea: {
    minHeight: 90,
  },
  topicGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  topicChip: {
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
  topicText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: "700",
  },
  hint: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 14,
  },
  codeHint: {
    color: colors.text,
    fontWeight: "800",
    fontFamily: "monospace",
  },
  pressed: {
    opacity: 0.75,
  },
});
