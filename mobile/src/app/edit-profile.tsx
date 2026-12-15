import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Avatar from "../components/Avatar";
import { colors, radii } from "../constants/theme";
import { useProfile } from "../../hooks/useProfile";

type FieldProps = {
  label: string;
  value: string;
  maxLength: number;
  onChangeText: (value: string) => void;
  multiline?: boolean;
  placeholder?: string;
};

const Field = ({ label, value, maxLength, onChangeText, multiline, placeholder }: FieldProps) => (
  <View style={styles.field}>
    <View style={styles.fieldHeader}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.counter}>
        {value.length}/{maxLength}
      </Text>
    </View>
    <TextInput
      value={value}
      onChangeText={onChangeText}
      maxLength={maxLength}
      placeholder={placeholder}
      placeholderTextColor={colors.textMuted}
      multiline={multiline}
      style={[styles.input, multiline && styles.inputMultiline]}
      textAlignVertical={multiline ? "top" : "center"}
    />
  </View>
);

export default function EditProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    currentUser,
    formData,
    updateFormField,
    saveProfile,
    isUpdating,
    isSuccess,
  } = useProfile();

  useEffect(() => {
    if (isSuccess) {
      router.back();
    }
  }, [isSuccess, router]);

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
            <Ionicons name="close" size={22} color={colors.text} />
          </Pressable>

          <Text style={styles.title}>Edit profile</Text>

          <Pressable
            onPress={saveProfile}
            disabled={isUpdating}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.saveButton,
              isUpdating && styles.saveButtonDisabled,
              pressed && styles.pressed,
            ]}
          >
            {isUpdating ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={styles.saveText}>Save</Text>
            )}
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 32 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.avatarRow}>
          <Avatar user={currentUser} size={72} />
          <Text style={styles.avatarHint}>Profile picture is managed by your sign-in provider.</Text>
        </View>

        <Field
          label="First name"
          value={formData.firstName}
          maxLength={50}
          onChangeText={(value) => updateFormField("firstName", value)}
        />
        <Field
          label="Last name"
          value={formData.lastName}
          maxLength={50}
          onChangeText={(value) => updateFormField("lastName", value)}
        />
        <Field
          label="Bio"
          value={formData.bio}
          maxLength={160}
          onChangeText={(value) => updateFormField("bio", value)}
          multiline
          placeholder="Describe yourself"
        />
        <Field
          label="Location"
          value={formData.location}
          maxLength={30}
          onChangeText={(value) => updateFormField("location", value)}
          placeholder="Add your location"
        />

        <View style={styles.switchRow}>
          <View style={styles.switchTextWrap}>
            <Text style={styles.switchTitle}>Akun privat</Text>
            <Text style={styles.switchHint}>
              Hanya pengikut yang bisa melihat postinganmu. Permintaan follow harus kamu terima dulu.
            </Text>
          </View>
          <Switch
            value={formData.isPrivate}
            onValueChange={(value) => updateFormField("isPrivate", value)}
            trackColor={{ false: colors.border, true: colors.blue }}
            thumbColor={colors.white}
            accessibilityLabel="Akun privat"
          />
        </View>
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
  cancel: {
    width: 36,
    height: 36,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: -8,
  },
  title: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "800",
  },
  saveButton: {
    backgroundColor: colors.blue,
    borderRadius: 999,
    height: 32,
    minWidth: 62,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    marginTop: 20,
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  switchTextWrap: {
    flex: 1,
  },
  switchTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  switchHint: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
  },
  saveText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.75,
  },
  content: {
    padding: 16,
    gap: 16,
  },
  avatarRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 4,
  },
  avatarHint: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
    flex: 1,
  },
  field: {
    gap: 6,
  },
  fieldHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  counter: {
    color: colors.textMuted,
    fontSize: 12,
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
  inputMultiline: {
    minHeight: 100,
  },
});
