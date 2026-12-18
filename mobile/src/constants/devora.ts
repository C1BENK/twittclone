import type { ComponentProps } from "react";
import { Ionicons } from "@expo/vector-icons";

import { getTechMeta } from "./tech";

export type TopicValue = "python" | "javascript" | "backend" | "frontend" | "general";

export type TopicMeta = {
  value: TopicValue;
  label: string;
  color: string;
  icon: ComponentProps<typeof Ionicons>["name"];
  tech: string;
};

export const TOPICS: TopicMeta[] = [
  { value: "python", label: "Python", color: "#4b8bbe", icon: "logo-python", tech: "python" },
  {
    value: "javascript",
    label: "JavaScript",
    color: "#f7df1e",
    icon: "logo-javascript",
    tech: "javascript",
  },
  { value: "backend", label: "Backend", color: "#3fb950", icon: "server-outline", tech: "backend" },
  { value: "frontend", label: "Frontend", color: "#61dafb", icon: "color-palette-outline", tech: "frontend" },
  { value: "general", label: "Umum", color: "#a1a1aa", icon: "chatbubbles-outline", tech: "general" },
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

export const snippetLanguageColor = (language: string) =>
  getTechMeta(language).color;
