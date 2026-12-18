import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import Avatar from "../../components/Avatar";
import CodeBlock from "../../components/CodeBlock";
import ConfirmDialog from "../../components/ConfirmDialog";
import EmptyState from "../../components/EmptyState";
import ScreenHeader from "../../components/ScreenHeader";
import TechIcon from "../../components/TechIcon";
import { snippetLanguageColor } from "../../constants/devora";
import { colors, radii } from "../../constants/theme";
import { useCurrentUser } from "../../../hooks/useCurrentUser";
import { useSnippet, useSnippetActions } from "../../../hooks/useSnippets";
import { formatRelativeTime } from "../../../utils/format";

export default function SnippetDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const snippetId = Array.isArray(id) ? id[0] : id;
  const { currentUser } = useCurrentUser();
  const snippetQuery = useSnippet(snippetId);
  const snippetActions = useSnippetActions(snippetId);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const snippet = snippetQuery.data;
  const isOwn = Boolean(snippet && snippet.user._id === currentUser?._id);

  if (snippetQuery.isLoading) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Snippet" />
        <View style={styles.centered}>
          <ActivityIndicator color={colors.text} />
        </View>
      </View>
    );
  }

  if (snippetQuery.error || !snippet) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Snippet" />
        <EmptyState
          icon="alert-circle-outline"
          title="Snippet tidak tersedia"
          subtitle="Mungkin sudah dihapus oleh penulisnya."
          actionLabel="Coba lagi"
          onAction={() => snippetQuery.refetch()}
        />
      </View>
    );
  }

  const langColor = snippetLanguageColor(snippet.language);

  const openProfile = (username: string) => {
    if (username === currentUser?.username) {
      router.push("/profile");
      return;
    }
    router.push(`/profile/${username}`);
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Snippet" subtitle={`oleh @${snippet.user.username}`} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.authorRow}>
          <Avatar user={snippet.user} size={42} onPress={() => openProfile(snippet.user.username)} />
          <Pressable
            onPress={() => openProfile(snippet.user.username)}
            accessibilityRole="button"
            style={styles.authorText}
          >
            <Text style={styles.authorName}>
              {snippet.user.firstName} {snippet.user.lastName}
            </Text>
            <Text style={styles.authorMeta}>
              @{snippet.user.username} · {formatRelativeTime(snippet.createdAt)}
            </Text>
          </Pressable>
          <View style={[styles.langBadge, { borderColor: `${langColor}40`, backgroundColor: `${langColor}1a` }]}>
            <TechIcon tech={snippet.language} size={13} color={langColor} />
            <Text style={[styles.langText, { color: langColor }]}>{snippet.language}</Text>
          </View>
        </View>

        <Text style={styles.title}>{snippet.title}</Text>
        {snippet.description ? <Text style={styles.description}>{snippet.description}</Text> : null}

        <CodeBlock code={snippet.code} language={snippet.language} />

        {snippet.tags.length > 0 ? (
          <View style={styles.tagsRow}>
            {snippet.tags.map((tag) => (
              <View key={tag} style={styles.tagChip}>
                <Text style={styles.tagText}>#{tag}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.actionsRow}>
          <Pressable
            onPress={snippetActions.toggleLike}
            accessibilityRole="button"
            accessibilityLabel={snippet.isLiked ? "Batal suka snippet" : "Suka snippet"}
            style={({ pressed }) => [styles.likeButton, pressed && styles.pressed]}
          >
            <Ionicons
              name={snippet.isLiked ? "heart" : "heart-outline"}
              size={20}
              color={snippet.isLiked ? colors.like : colors.textSecondary}
            />
            <Text style={[styles.likeText, snippet.isLiked && { color: colors.like }]}>
              {snippet.likesCount} suka
            </Text>
          </Pressable>

          {isOwn ? (
            <Pressable
              onPress={() => setConfirmDelete(true)}
              accessibilityRole="button"
              accessibilityLabel="Hapus snippet"
              style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}
            >
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
              <Text style={styles.deleteText}>Hapus</Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={confirmDelete}
        title="Hapus snippet?"
        message="Snippet ini akan dihapus permanen dari Devora."
        confirmLabel="Hapus"
        cancelLabel="Batal"
        destructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          setConfirmDelete(false);
          try {
            await snippetActions.deleteSnippet();
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace("/rooms");
            }
          } catch {
            // The hook shows the error.
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  authorText: {
    flex: 1,
    minWidth: 0,
  },
  authorName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "800",
  },
  authorMeta: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 1,
  },
  langBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  langText: {
    fontSize: 11,
    fontWeight: "800",
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "800",
    marginTop: 16,
    lineHeight: 28,
  },
  description: {
    color: colors.textSecondary,
    fontSize: 15,
    lineHeight: 21,
    marginTop: 6,
  },
  tagsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  tagChip: {
    backgroundColor: colors.blueSoft,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tagText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "700",
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 20,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  likeButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  likeText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: "700",
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.sm,
  },
  deleteText: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.75,
  },
});
