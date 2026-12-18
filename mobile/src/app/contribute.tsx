import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useEffect, useRef, useState } from "react";
import type { ComponentProps } from "react";
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import ScreenHeader from "../components/ScreenHeader";
import { colors, radii } from "../constants/theme";
import { showAlert } from "../../utils/alert";

const REPO_URL = "https://github.com/C1BENK/twittclone";
const WEB_EDITOR_URL = "https://github.dev/C1BENK/twittclone";
const CONTRIBUTING_URL = `${REPO_URL}/blob/main/CONTRIBUTING.md`;
const ISSUES_URL = `${REPO_URL}/issues`;
const PULLS_URL = `${REPO_URL}/pulls`;
const COMPARE_URL = `${REPO_URL}/compare`;

const MONO_FONT = Platform.select({
  ios: "Menlo",
  android: "monospace",
  default: "monospace",
});

type StepLink = {
  label: string;
  url: string;
};

type Step = {
  title: string;
  detail: string;
  command?: string;
  links?: StepLink[];
};

const STEPS: Step[] = [
  {
    title: "Fork repo di GitHub",
    detail:
      "Buka repo publik Devora lalu klik Fork di kanan atas. Semua perubahan kamu dikerjakan di repo hasil fork.",
    links: [{ label: "Buka repo", url: REPO_URL }],
  },
  {
    title: "Clone hasil fork",
    detail: "Ganti USERNAME dengan nama akun GitHub kamu.",
    command: "git clone https://github.com/USERNAME/twittclone.git",
  },
  {
    title: "Buat branch baru",
    detail: "Satu perubahan UI satu branch, biar pull request gampang direview.",
    command: "git checkout -b ui/nama-perubahan",
  },
  {
    title: "Jalankan versi web",
    detail:
      "Butuh Node.js 20 atau lebih baru. Isi mobile/.env dengan EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY dulu sebelum menjalankan perintah ini.",
    command: "cd mobile && npm install && npx expo start --web",
  },
  {
    title: "Edit UI di VS Code",
    detail:
      "Buka folder proyek di VS Code, atau tekan Edit di VS Code di atas untuk memakai VS Code di browser. File UI yang sering diubah ada di daftar bawah.",
  },
  {
    title: "Cek lalu kirim pull request",
    detail:
      "Pastikan cek tipe dan lint lolos, commit perubahan, lalu push branch dari hasil fork kamu.",
    command: "git push origin ui/nama-perubahan",
    links: [
      { label: "Buat pull request", url: COMPARE_URL },
      { label: "Daftar PR", url: PULLS_URL },
    ],
  },
];

type UiFile = {
  label: string;
  path: string;
  note: string;
};

const UI_FILES: UiFile[] = [
  {
    label: "Tema hitam",
    path: "mobile/src/constants/theme.ts",
    note: "Warna, radius, dan token jarak",
  },
  {
    label: "Ikon teknologi",
    path: "mobile/src/constants/tech.ts",
    note: "Ikon Python, JavaScript, React, dan lainnya",
  },
  {
    label: "Kartu postingan",
    path: "mobile/src/components/PostCard.tsx",
    note: "Tampilan postingan di feed",
  },
  {
    label: "Halaman profil",
    path: "mobile/src/components/ProfileView.tsx",
    note: "Header profil, skill, dan tab",
  },
  {
    label: "Navigasi bawah",
    path: "mobile/src/app/(tabs)/_layout.tsx",
    note: "Tab Beranda sampai Profil",
  },
  {
    label: "Beranda",
    path: "mobile/src/app/(tabs)/index.tsx",
    note: "Header feed, tab, dan tombol tulis",
  },
  {
    label: "Chat room",
    path: "mobile/src/app/room/[slug].tsx",
    note: "Pesan, balasan, dan editor kode",
  },
];

const CHECKLIST = [
  "Halaman sudah dicek di layar HP dan web.",
  "npx tsc --noEmit dan npx expo lint lolos.",
  "Screenshot sebelum dan sesudah dilampirkan di deskripsi PR.",
  "Tema tetap hitam dan ikon teknologi tetap ikon asli, bukan emoji.",
  "Tidak ada tombol mati atau teks contoh yang tertinggal.",
];

const OTHER_LINKS: {
  label: string;
  url: string;
  icon: ComponentProps<typeof MaterialCommunityIcons>["name"];
}[] = [
  {
    label: "Panduan lengkap di CONTRIBUTING.md",
    url: CONTRIBUTING_URL,
    icon: "book-open-page-variant-outline",
  },
  {
    label: "Laporkan bug UI",
    url: ISSUES_URL,
    icon: "bug-outline",
  },
  {
    label: "Pull request yang masuk",
    url: PULLS_URL,
    icon: "source-pull",
  },
];

const repoFileUrl = (path: string) =>
  `${REPO_URL}/blob/main/${path.split("/").map(encodeURIComponent).join("/")}`;

export default function ContributeScreen() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (copiedTimer.current) clearTimeout(copiedTimer.current);
    },
    []
  );

  const openUrl = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      showAlert("Tautan gagal dibuka", `Salin alamat ini ke browser: ${url}`);
    }
  };

  const copyCommand = async (key: string, command: string) => {
    try {
      const copied = await Clipboard.setStringAsync(command);
      if (!copied) throw new Error("clipboard rejected");

      setCopiedKey(key);
      if (copiedTimer.current) clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      showAlert("Perintah gagal disalin", "Pilih teks perintah lalu salin manual.");
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Kontribusi UI"
        subtitle="Ganti tampilan Devora lewat pull request"
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.repoCard}>
          <View style={styles.repoTop}>
            <View style={styles.repoIcon}>
              <MaterialCommunityIcons name="github" size={24} color={colors.text} />
            </View>
            <View style={styles.repoCopy}>
              <Text style={styles.repoName}>C1BENK/twittclone</Text>
              <Text style={styles.repoMeta}>Repo publik · branch main</Text>
            </View>
          </View>

          <Text style={styles.repoBody}>
            Kode Devora terbuka. Edit UI di VS Code atau langsung di browser, lalu
            kirim pull request ke branch main.
          </Text>

          <View style={styles.repoActions}>
            <Pressable
              onPress={() => openUrl(REPO_URL)}
              accessibilityRole="link"
              accessibilityLabel="Buka repo GitHub Devora"
              style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
            >
              <MaterialCommunityIcons name="github" size={16} color={colors.onAccent} />
              <Text style={styles.primaryButtonText}>Buka repo</Text>
            </Pressable>

            <Pressable
              onPress={() => openUrl(WEB_EDITOR_URL)}
              accessibilityRole="link"
              accessibilityLabel="Edit repo Devora di VS Code browser"
              style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
            >
              <MaterialCommunityIcons
                name="open-in-new"
                size={15}
                color={colors.text}
              />
              <Text style={styles.secondaryButtonText}>Edit di VS Code</Text>
            </Pressable>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Alur kontribusi</Text>

        {STEPS.map((step, index) => {
          const isCopied = copiedKey === step.title;

          return (
            <View key={step.title} style={styles.stepCard}>
              <View style={styles.stepTop}>
                <View style={styles.stepNumber}>
                  <Text style={styles.stepNumberText}>{index + 1}</Text>
                </View>
                <Text style={styles.stepTitle}>{step.title}</Text>
              </View>

              <Text style={styles.stepDetail}>{step.detail}</Text>

              {step.command ? (
                <View style={styles.commandRow}>
                  <Text style={styles.commandText} selectable>
                    {step.command}
                  </Text>
                  <Pressable
                    onPress={() => copyCommand(step.title, step.command as string)}
                    accessibilityRole="button"
                    accessibilityLabel={
                      isCopied
                        ? "Perintah tersalin ke clipboard"
                        : `Salin perintah ${step.command}`
                    }
                    style={({ pressed }) => [
                      styles.copyButton,
                      isCopied && styles.copyButtonActive,
                      pressed && styles.pressed,
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={isCopied ? "check" : "content-copy"}
                      size={14}
                      color={isCopied ? colors.text : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.copyButtonText,
                        isCopied && styles.copyButtonTextActive,
                      ]}
                    >
                      {isCopied ? "Tersalin" : "Salin"}
                    </Text>
                  </Pressable>
                </View>
              ) : null}

              {step.links?.length ? (
                <View style={styles.stepLinks}>
                  {step.links.map((link) => (
                    <Pressable
                      key={link.url}
                      onPress={() => openUrl(link.url)}
                      accessibilityRole="link"
                      accessibilityLabel={`${link.label} di GitHub`}
                      style={({ pressed }) => [styles.stepLink, pressed && styles.pressed]}
                    >
                      <Text style={styles.stepLinkText}>{link.label}</Text>
                      <MaterialCommunityIcons
                        name="open-in-new"
                        size={13}
                        color={colors.text}
                      />
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
          );
        })}

        <Text style={styles.sectionTitle}>File UI yang sering diubah</Text>

        <View style={styles.fileList}>
          {UI_FILES.map((file, index) => (
            <Pressable
              key={file.path}
              onPress={() => openUrl(repoFileUrl(file.path))}
              accessibilityRole="link"
              accessibilityLabel={`Buka ${file.path} di GitHub`}
              style={({ pressed }) => [
                styles.fileRow,
                index < UI_FILES.length - 1 && styles.fileRowBorder,
                pressed && styles.fileRowPressed,
              ]}
            >
              <View style={styles.fileIcon}>
                <MaterialCommunityIcons
                  name="file-code-outline"
                  size={17}
                  color={colors.textSecondary}
                />
              </View>
              <View style={styles.fileCopy}>
                <Text style={styles.fileLabel}>{file.label}</Text>
                <Text style={styles.fileNote}>{file.note}</Text>
                <Text style={styles.filePath}>{file.path}</Text>
              </View>
              <MaterialCommunityIcons
                name="open-in-new"
                size={14}
                color={colors.textMuted}
              />
            </Pressable>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Sebelum kirim PR</Text>

        <View style={styles.checkCard}>
          {CHECKLIST.map((item) => (
            <View key={item} style={styles.checkRow}>
              <MaterialCommunityIcons
                name="check-circle-outline"
                size={16}
                color={colors.textSecondary}
              />
              <Text style={styles.checkText}>{item}</Text>
            </View>
          ))}
        </View>

        <View style={styles.linksCard}>
          <Text style={styles.linksTitle}>Tautan lain</Text>
          {OTHER_LINKS.map((link, index) => (
            <Pressable
              key={link.url}
              onPress={() => openUrl(link.url)}
              accessibilityRole="link"
              accessibilityLabel={`${link.label} di GitHub`}
              style={({ pressed }) => [
                styles.linkRow,
                index < OTHER_LINKS.length - 1 && styles.linkRowBorder,
                pressed && styles.pressed,
              ]}
            >
              <MaterialCommunityIcons
                name={link.icon}
                size={17}
                color={colors.textSecondary}
              />
              <Text style={styles.linkText}>{link.label}</Text>
              <MaterialCommunityIcons
                name="open-in-new"
                size={14}
                color={colors.textMuted}
              />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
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
  repoCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    padding: 14,
    marginBottom: 20,
  },
  repoTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  repoIcon: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
  },
  repoCopy: {
    flex: 1,
    minWidth: 0,
  },
  repoName: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  repoMeta: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  repoBody: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 12,
  },
  repoActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 14,
  },
  primaryButton: {
    flex: 1,
    height: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: radii.md,
    backgroundColor: colors.blue,
  },
  primaryButtonText: {
    color: colors.onAccent,
    fontSize: 13,
    fontWeight: "700",
  },
  secondaryButton: {
    flex: 1,
    height: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  secondaryButtonText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 10,
    marginTop: 4,
  },
  stepCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    padding: 14,
    marginBottom: 10,
  },
  stepTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumberText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "700",
  },
  stepTitle: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  stepDetail: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
  },
  commandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 10,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.background,
  },
  commandText: {
    flex: 1,
    color: colors.text,
    fontSize: 12,
    lineHeight: 17,
    fontFamily: MONO_FONT,
  },
  copyButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    height: 30,
    paddingHorizontal: 9,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  copyButtonActive: {
    borderColor: colors.blue,
  },
  copyButtonText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
  },
  copyButtonTextActive: {
    color: colors.text,
  },
  stepLinks: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },
  stepLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    height: 34,
    paddingHorizontal: 10,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  stepLinkText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "700",
  },
  fileList: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    overflow: "hidden",
    marginBottom: 20,
  },
  fileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
  },
  fileRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  fileRowPressed: {
    backgroundColor: colors.surfaceElevated,
  },
  fileIcon: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
  },
  fileCopy: {
    flex: 1,
    minWidth: 0,
  },
  fileLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  fileNote: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 1,
  },
  filePath: {
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 15,
    marginTop: 2,
    fontFamily: MONO_FONT,
  },
  checkCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    padding: 14,
    gap: 10,
    marginBottom: 20,
  },
  checkRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  checkText: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  linksCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingBottom: 4,
  },
  linksTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
    paddingTop: 12,
    paddingBottom: 4,
  },
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    minHeight: 44,
    paddingVertical: 8,
  },
  linkRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  linkText: {
    flex: 1,
    color: colors.text,
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 18,
  },
  pressed: {
    opacity: 0.75,
  },
});
