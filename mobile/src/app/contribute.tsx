import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import Avatar from "../components/Avatar";
import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";
import ScreenHeader from "../components/ScreenHeader";
import { colors, radii } from "../constants/theme";
import { useContributions } from "../../hooks/useContributions";
import { useCurrentUser } from "../../hooks/useCurrentUser";
import { formatRelativeTime } from "../../utils/format";
import type { Contribution, ContributionCategory } from "../../utils/types";

const CATEGORIES: { value: ContributionCategory | "all"; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "ui", label: "UI" },
  { value: "fitur", label: "Fitur" },
  { value: "bug", label: "Bug" },
  { value: "lainnya", label: "Lainnya" },
];

const FORM_CATEGORIES = CATEGORIES.filter((item) => item.value !== "all") as {
  value: ContributionCategory;
  label: string;
}[];

const GITHUB_REPO_URL = "https://github.com/C1BENK/twittclone";
const MIN_TITLE = 5;
const MIN_BODY = 10;

const categoryLabel = (category: ContributionCategory) =>
  CATEGORIES.find((item) => item.value === category)?.label ?? "Lainnya";

export default function ContributeScreen() {
  const router = useRouter();
  const { currentUser } = useCurrentUser();
  const [category, setCategory] = useState<ContributionCategory | "all">("all");
  const {
    contributions,
    isLoading,
    isRefetching,
    isFetchingNextPage,
    hasNextPage,
    error,
    refetch,
    fetchNextPage,
    toggleVote,
    createContributionAsync,
    isCreating,
    deleteContribution,
  } = useContributions(category);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [formCategory, setFormCategory] = useState<ContributionCategory>("ui");
  const [formError, setFormError] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Contribution | null>(null);

  const canSubmit =
    title.trim().length >= MIN_TITLE && body.trim().length >= MIN_BODY && !isCreating;

  const resetForm = () => {
    setTitle("");
    setBody("");
    setFormCategory("ui");
    setFormError("");
  };

  const handleSubmit = async () => {
    const cleanTitle = title.trim();
    const cleanBody = body.trim();

    if (cleanTitle.length < MIN_TITLE) {
      setFormError(`Judul minimal ${MIN_TITLE} karakter.`);
      return;
    }

    if (cleanBody.length < MIN_BODY) {
      setFormError(`Penjelasan minimal ${MIN_BODY} karakter.`);
      return;
    }

    setFormError("");

    try {
      await createContributionAsync({
        title: cleanTitle,
        body: cleanBody,
        category: formCategory,
      });
      resetForm();
      setIsFormOpen(false);
      if (category !== "all" && category !== formCategory) {
        setCategory("all");
      }
    } catch {
      // The hook shows the server error; keep the draft for another try.
    }
  };

  const openProfile = (username: string) => {
    if (username === currentUser?.username) {
      router.push("/profile");
      return;
    }
    router.push(`/profile/${username}`);
  };

  const renderContribution = (item: Contribution) => {
    const isOwn = item.user._id === currentUser?._id;

    return (
      <View key={item._id} style={styles.card}>
        <View style={styles.cardTop}>
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryBadgeText}>{categoryLabel(item.category)}</Text>
          </View>
          <Text style={styles.timeText}>{formatRelativeTime(item.createdAt)}</Text>
          {isOwn ? (
            <Pressable
              onPress={() => setPendingDelete(item)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Hapus ide ${item.title}`}
              style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}
            >
              <MaterialCommunityIcons name="trash-can-outline" size={15} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <Text style={styles.cardTitle}>{item.title}</Text>
        <Text style={styles.cardBody}>{item.body}</Text>

        <View style={styles.cardFooter}>
          <Pressable
            onPress={() => openProfile(item.user.username)}
            accessibilityRole="button"
            accessibilityLabel={`Buka profil ${item.user.username}`}
            style={styles.authorRow}
          >
            <Avatar user={item.user} size={24} />
            <Text style={styles.authorName} numberOfLines={1}>
              @{item.user.username}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => toggleVote(item._id)}
            accessibilityRole="button"
            accessibilityLabel={
              item.isVoted ? `Batalkan dukungan untuk ${item.title}` : `Dukung ide ${item.title}`
            }
            accessibilityState={{ selected: item.isVoted }}
            style={({ pressed }) => [
              styles.voteButton,
              item.isVoted && styles.voteButtonActive,
              pressed && styles.pressed,
            ]}
          >
            <MaterialCommunityIcons
              name={item.isVoted ? "arrow-up-bold" : "arrow-up-bold-outline"}
              size={16}
              color={item.isVoted ? colors.onAccent : colors.textSecondary}
            />
            <Text style={[styles.voteText, item.isVoted && styles.voteTextActive]}>
              {item.votesCount}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScreenHeader
        title="Papan ide"
        subtitle="Usul perbaikan UI, fitur web, atau laporkan bug"
      />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.introRow}>
          <Pressable
            onPress={() => setIsFormOpen((open) => !open)}
            accessibilityRole="button"
            accessibilityLabel={isFormOpen ? "Tutup formulir ide" : "Tulis ide baru"}
            style={({ pressed }) => [styles.newIdeaButton, pressed && styles.pressed]}
          >
            <MaterialCommunityIcons
              name={isFormOpen ? "close" : "plus"}
              size={17}
              color={colors.onAccent}
            />
            <Text style={styles.newIdeaText}>{isFormOpen ? "Batal" : "Tulis ide"}</Text>
          </Pressable>

          <Pressable
            onPress={() => refetch()}
            disabled={isRefetching}
            accessibilityRole="button"
            accessibilityLabel="Muat ulang daftar ide"
            style={({ pressed }) => [styles.refreshButton, pressed && styles.pressed]}
          >
            {isRefetching ? (
              <ActivityIndicator size="small" color={colors.textSecondary} />
            ) : (
              <MaterialCommunityIcons name="refresh" size={18} color={colors.textSecondary} />
            )}
          </Pressable>
        </View>

        {isFormOpen ? (
          <View style={styles.formCard}>
            <Text style={styles.formLabel}>Judul singkat</Text>
            <TextInput
              value={title}
              onChangeText={(value) => {
                setTitle(value);
                if (formError) setFormError("");
              }}
              placeholder="Contoh: Tambah mode terang di halaman room"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              maxLength={120}
              accessibilityLabel="Judul ide"
            />

            <Text style={styles.formLabel}>Detail</Text>
            <TextInput
              value={body}
              onChangeText={(value) => {
                setBody(value);
                if (formError) setFormError("");
              }}
              placeholder="Bagian mana yang perlu diubah dan kenapa"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, styles.textArea]}
              multiline
              maxLength={2000}
              textAlignVertical="top"
              accessibilityLabel="Detail ide"
            />

            <Text style={styles.formLabel}>Kategori</Text>
            <View style={styles.chipRow}>
              {FORM_CATEGORIES.map((item) => (
                <Pressable
                  key={item.value}
                  onPress={() => setFormCategory(item.value)}
                  accessibilityRole="button"
                  accessibilityLabel={`Kategori ${item.label}`}
                  accessibilityState={{ selected: formCategory === item.value }}
                  style={[
                    styles.chip,
                    formCategory === item.value && styles.chipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      formCategory === item.value && styles.chipTextActive,
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {formError ? <Text style={styles.formError}>{formError}</Text> : null}

            <Pressable
              onPress={handleSubmit}
              disabled={!canSubmit}
              accessibilityRole="button"
              accessibilityLabel="Kirim ide"
              accessibilityState={{ disabled: !canSubmit }}
              style={({ pressed }) => [
                styles.submitButton,
                !canSubmit && styles.submitButtonDisabled,
                pressed && canSubmit && styles.pressed,
              ]}
            >
              {isCreating ? (
                <ActivityIndicator size="small" color={colors.onAccent} />
              ) : (
                <Text style={styles.submitText}>Kirim ide</Text>
              )}
            </Pressable>
          </View>
        ) : null}

        <View style={styles.filterRow}>
          {CATEGORIES.map((item) => (
            <Pressable
              key={item.value}
              onPress={() => setCategory(item.value)}
              accessibilityRole="button"
              accessibilityLabel={`Filter ${item.label}`}
              accessibilityState={{ selected: category === item.value }}
              style={[styles.filterChip, category === item.value && styles.filterChipActive]}
            >
              <Text
                style={[
                  styles.filterChipText,
                  category === item.value && styles.filterChipTextActive,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {isLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.text} />
          </View>
        ) : error ? (
          <EmptyState
            icon="cloud-offline-outline"
            title="Papan ide gagal dimuat"
            subtitle="Koneksi ke server mungkin sedang lambat."
            actionLabel="Coba lagi"
            onAction={() => refetch()}
          />
        ) : contributions.length === 0 ? (
          <EmptyState
            icon="bulb-outline"
            title="Belum ada ide di sini"
            subtitle={
              category === "all"
                ? "Tulis satu usulan konkret soal tampilan atau fitur yang bikin kamu kesulitan."
                : "Belum ada usulan untuk kategori ini. Coba lihat kategori lain."
            }
            actionLabel="Tulis ide"
            onAction={() => setIsFormOpen(true)}
          />
        ) : (
          contributions.map(renderContribution)
        )}

        {hasNextPage ? (
          <Pressable
            onPress={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            accessibilityRole="button"
            accessibilityLabel="Muat ide lainnya"
            style={({ pressed }) => [styles.moreButton, pressed && styles.pressed]}
          >
            {isFetchingNextPage ? (
              <ActivityIndicator size="small" color={colors.textSecondary} />
            ) : (
              <Text style={styles.moreText}>Muat ide lainnya</Text>
            )}
          </Pressable>
        ) : null}

        <View style={styles.githubCard}>
          <MaterialCommunityIcons name="github" size={20} color={colors.text} />
          <View style={styles.githubCopy}>
            <Text style={styles.githubTitle}>Mau langsung ubah kodenya?</Text>
            <Text style={styles.githubBody}>
              Repositori Devora terbuka di GitHub. Kirim pull request atau buka issue di sana.
            </Text>
          </View>
          <Pressable
            onPress={() => {
              Linking.openURL(GITHUB_REPO_URL).catch(() => {});
            }}
            accessibilityRole="link"
            accessibilityLabel="Buka repositori GitHub Devora"
            style={({ pressed }) => [styles.githubLink, pressed && styles.pressed]}
          >
            <Text style={styles.githubLinkText}>GitHub</Text>
            <MaterialCommunityIcons name="open-in-new" size={14} color={colors.text} />
          </Pressable>
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={Boolean(pendingDelete)}
        title="Hapus ide?"
        message="Ide ini akan dihapus permanen dari papan ide."
        confirmLabel="Hapus"
        cancelLabel="Batal"
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) deleteContribution(pendingDelete._id);
          setPendingDelete(null);
        }}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 40,
  },
  introRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  newIdeaButton: {
    flex: 1,
    height: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: radii.md,
    backgroundColor: colors.blue,
  },
  newIdeaText: {
    color: colors.onAccent,
    fontSize: 14,
    fontWeight: "700",
  },
  refreshButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  formCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    padding: 14,
    marginBottom: 14,
  },
  formLabel: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    minHeight: 42,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    color: colors.text,
    fontSize: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  textArea: {
    minHeight: 96,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  chipActive: {
    borderColor: colors.blue,
    backgroundColor: colors.blueSoft,
  },
  chipText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  chipTextActive: {
    color: colors.text,
  },
  formError: {
    color: colors.danger,
    fontSize: 12,
    marginTop: 10,
  },
  submitButton: {
    height: 42,
    borderRadius: radii.md,
    backgroundColor: colors.blue,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 14,
  },
  submitButtonDisabled: {
    opacity: 0.4,
  },
  submitText: {
    color: colors.onAccent,
    fontSize: 14,
    fontWeight: "700",
  },
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },
  filterChip: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  filterChipActive: {
    borderColor: colors.blue,
    backgroundColor: colors.blueSoft,
  },
  filterChipText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  filterChipTextActive: {
    color: colors.text,
  },
  loading: {
    paddingVertical: 40,
    alignItems: "center",
  },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    padding: 14,
    marginBottom: 10,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  categoryBadge: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  categoryBadgeText: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: "700",
  },
  timeText: {
    color: colors.textMuted,
    fontSize: 12,
    marginLeft: "auto",
  },
  deleteButton: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 22,
    marginTop: 10,
  },
  cardBody: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 5,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 1,
  },
  authorName: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  voteButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    height: 32,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  voteButtonActive: {
    borderColor: colors.blue,
    backgroundColor: colors.blue,
  },
  voteText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: "700",
  },
  voteTextActive: {
    color: colors.onAccent,
  },
  moreButton: {
    alignSelf: "center",
    height: 36,
    paddingHorizontal: 16,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  moreText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  githubCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    padding: 14,
    marginTop: 18,
  },
  githubCopy: {
    flex: 1,
    minWidth: 0,
  },
  githubTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  githubBody: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  githubLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    height: 32,
    paddingHorizontal: 10,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  githubLinkText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.75,
  },
});
