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

import { Image } from "expo-image";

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
    uploadAvatarPhoto,
    uploadBannerPhoto,
    uploadingField,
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
            accessibilityLabel="Tutup"
            style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}
          >
            <Ionicons name="close" size={22} color={colors.text} />
          </Pressable>

          <Text style={styles.title}>Edit profil</Text>

          <Pressable
            onPress={saveProfile}
            disabled={isUpdating}
            accessibilityRole="button"
            accessibilityLabel="Simpan profil"
            style={({ pressed }) => [
              styles.saveButton,
              isUpdating && styles.saveButtonDisabled,
              pressed && styles.pressed,
            ]}
          >
            {isUpdating ? (
              <ActivityIndicator size="small" color={colors.onAccent} />
            ) : (
              <Text style={styles.saveText}>Simpan</Text>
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
        <Pressable
          onPress={uploadBannerPhoto}
          accessibilityRole="button"
          accessibilityLabel="Ganti banner"
          style={({ pressed }) => [styles.bannerPress, pressed && styles.pressed]}
        >
          {currentUser?.bannerImage ? (
            <Image
              source={{ uri: currentUser.bannerImage }}
              style={styles.bannerImage}
              contentFit="cover"
            />
          ) : (
            <View style={styles.bannerPlaceholder}>
              <Ionicons name="image-outline" size={28} color={colors.textSecondary} />
            </View>
          )}
          <View style={styles.bannerOverlay}>
            {uploadingField === "bannerImage" ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={styles.bannerOverlayText}>Ganti banner</Text>
            )}
          </View>
        </Pressable>

        <View style={styles.avatarRow}>
          <Pressable
            onPress={uploadAvatarPhoto}
            accessibilityRole="button"
            accessibilityLabel="Ganti foto profil"
            style={styles.avatarPress}
          >
            <Avatar user={currentUser} size={72} />
            {uploadingField === "profilePicture" ? (
              <View style={styles.uploadOverlay}>
                <ActivityIndicator color={colors.white} />
              </View>
            ) : null}
          </Pressable>
          <Text style={styles.avatarHint}>Ketuk fotomu buat ganti gambar profil.</Text>
        </View>

        <Field
          label="Nama depan"
          value={formData.firstName}
          maxLength={50}
          onChangeText={(value) => updateFormField("firstName", value)}
        />
        <Field
          label="Nama belakang"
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
          placeholder="Ceritakan tentang dirimu"
        />
        <Field
          label="Headline"
          value={formData.headline}
          maxLength={80}
          onChangeText={(value) => updateFormField("headline", value)}
          placeholder="Fullstack Developer · React & Node"
        />
        <Field
          label="Lokasi"
          value={formData.location}
          maxLength={30}
          onChangeText={(value) => updateFormField("location", value)}
          placeholder="Tambah lokasi"
        />
        <Field
          label="Skills (pisahkan dengan koma)"
          value={formData.skillsText}
          maxLength={240}
          onChangeText={(value) => updateFormField("skillsText", value)}
          placeholder="React, TypeScript, Python, MongoDB"
        />
        <Field
          label="URL GitHub"
          value={formData.githubUrl}
          maxLength={120}
          onChangeText={(value) => updateFormField("githubUrl", value)}
          placeholder="https://github.com/username"
        />
        <Field
          label="URL website atau portofolio"
          value={formData.websiteUrl}
          maxLength={120}
          onChangeText={(value) => updateFormField("websiteUrl", value)}
          placeholder="https://your-site.dev"
        />

        <View style={styles.switchRow}>
          <View style={styles.switchTextWrap}>
            <Text style={styles.switchTitle}>Terbuka untuk kolaborasi</Text>
            <Text style={styles.switchHint}>
              Tampilkan badge di profil bahwa kamu siap diajak kerja sama proyek.
            </Text>
          </View>
          <Switch
            value={formData.openToCollaborate}
            onValueChange={(value) => updateFormField("openToCollaborate", value)}
            trackColor={{ false: colors.border, true: colors.blue }}
            thumbColor={formData.openToCollaborate ? colors.onAccent : colors.textSecondary}
            accessibilityLabel="Terbuka untuk kolaborasi"
          />
        </View>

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
            thumbColor={formData.isPrivate ? colors.onAccent : colors.textSecondary}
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
  saveButton: {
    backgroundColor: colors.blue,
    borderRadius: 10,
    height: 32,
    minWidth: 70,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  saveButtonDisabled: {
    opacity: 0.5,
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
    color: colors.onAccent,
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
  bannerPress: {
    height: 130,
    borderRadius: radii.md,
    overflow: "hidden",
    marginBottom: 4,
  },
  bannerImage: {
    width: "100%",
    height: "100%",
  },
  bannerPlaceholder: {
    flex: 1,
    backgroundColor: colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
  },
  bannerOverlay: {
    position: "absolute",
    right: 10,
    bottom: 10,
    backgroundColor: "rgba(0,0,0,0.55)",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minWidth: 34,
    alignItems: "center",
  },
  bannerOverlayText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "700",
  },
  avatarPress: {
    position: "relative",
  },
  uploadOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.45)",
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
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
