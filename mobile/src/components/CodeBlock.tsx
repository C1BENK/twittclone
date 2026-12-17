import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";

import { colors, radii } from "../constants/theme";
import { snippetLanguageColor } from "../constants/devora";

type CodeBlockProps = {
  code: string;
  language?: string;
  compact?: boolean;
};

const copyToClipboard = async (code: string) => {
  const nav = (globalThis as { navigator?: { clipboard?: { writeText?: (text: string) => Promise<void> } } })
    .navigator;

  if (nav?.clipboard?.writeText) {
    await nav.clipboard.writeText(code);
    return;
  }

  await Share.share({ message: code });
};

const CodeBlock = ({ code, language = "text", compact = false }: CodeBlockProps) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await copyToClipboard(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard is unavailable; nothing else to do.
    }
  };

  return (
    <View style={[styles.wrapper, compact && styles.wrapperCompact]}>
      <View style={styles.header}>
        <View style={styles.languageBadge}>
          <View
            style={[
              styles.languageDot,
              { backgroundColor: snippetLanguageColor(language) },
            ]}
          />
          <Text style={styles.languageText}>{language || "text"}</Text>
        </View>
        <Pressable
          onPress={handleCopy}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Copy code"
          style={({ pressed }) => [styles.copyButton, pressed && styles.pressed]}
        >
          <Ionicons
            name={copied ? "checkmark" : "copy-outline"}
            size={14}
            color={copied ? colors.repost : colors.textSecondary}
          />
          <Text style={[styles.copyText, copied && styles.copyTextDone]}>
            {copied ? "Copied" : "Copy"}
          </Text>
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Text selectable style={styles.code}>
          {code}
        </Text>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: colors.codeBg,
    borderWidth: 1,
    borderColor: colors.codeBorder,
    borderRadius: radii.md,
    overflow: "hidden",
    marginTop: 8,
  },
  wrapperCompact: {
    marginTop: 6,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.codeBorder,
    backgroundColor: "#11161d",
  },
  languageBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  languageDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  languageText: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  copyButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  copyText: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: "600",
  },
  copyTextDone: {
    color: colors.repost,
  },
  pressed: {
    opacity: 0.7,
  },
  code: {
    color: colors.codeText,
    fontFamily: "monospace",
    fontSize: 13,
    lineHeight: 19,
    padding: 12,
    minWidth: "100%",
  },
});

export default CodeBlock;
