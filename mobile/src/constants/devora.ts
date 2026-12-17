import type { ComponentProps } from "react";
import { Ionicons } from "@expo/vector-icons";

export type TopicValue = "python" | "javascript" | "backend" | "frontend" | "general";

export type TopicMeta = {
  value: TopicValue;
  label: string;
  color: string;
  icon: ComponentProps<typeof Ionicons>["name"];
};

export const TOPICS: TopicMeta[] = [
  { value: "python", label: "Python", color: "#3776ab", icon: "logo-python" },
  { value: "javascript", label: "JavaScript", color: "#e8c500", icon: "logo-javascript" },
  { value: "backend", label: "Backend", color: "#00ba7c", icon: "server-outline" },
  { value: "frontend", label: "Frontend", color: "#ff7a45", icon: "color-palette-outline" },
  { value: "general", label: "Umum", color: "#7c5cff", icon: "chatbubbles-outline" },
];

export const getTopicMeta = (topic?: string): TopicMeta =>
  TOPICS.find((item) => item.value === topic) ?? TOPICS[TOPICS.length - 1];

export const CODE_LANGUAGES = [
  "javascript",
  "typescript",
  "python",
  "html",
  "css",
  "jsx",
  "tsx",
  "json",
  "sql",
  "bash",
  "go",
  "java",
  "php",
  "csharp",
  "cpp",
  "markdown",
  "text",
];

export const snippetLanguageColor = (language: string) => {
  const map: Record<string, string> = {
    javascript: "#e8c500",
    typescript: "#3178c6",
    python: "#3776ab",
    html: "#e34f26",
    css: "#264de4",
    sql: "#00ba7c",
    bash: "#4eaa25",
    go: "#00add8",
    java: "#f89820",
    php: "#777bb4",
    csharp: "#9b4f96",
    cpp: "#00599c",
  };

  return map[language] ?? "#7c5cff";
};
