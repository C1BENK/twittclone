import type { ComponentProps } from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";

export type TechGlyph = ComponentProps<typeof MaterialCommunityIcons>["name"];

type TechMeta = {
  glyph: TechGlyph;
  color: string;
  label: string;
};

const DEFAULT_TECH: TechMeta = {
  glyph: "code-braces",
  color: "#a1a1aa",
  label: "Kode",
};

export const TECH_META: Record<string, TechMeta> = {
  python: { glyph: "language-python", color: "#4b8bbe", label: "Python" },
  javascript: { glyph: "language-javascript", color: "#f7df1e", label: "JavaScript" },
  js: { glyph: "language-javascript", color: "#f7df1e", label: "JavaScript" },
  typescript: { glyph: "language-typescript", color: "#4d97e8", label: "TypeScript" },
  ts: { glyph: "language-typescript", color: "#4d97e8", label: "TypeScript" },
  react: { glyph: "react", color: "#61dafb", label: "React" },
  jsx: { glyph: "react", color: "#61dafb", label: "JSX" },
  tsx: { glyph: "react", color: "#61dafb", label: "TSX" },
  node: { glyph: "nodejs", color: "#5fa04e", label: "Node.js" },
  nodejs: { glyph: "nodejs", color: "#5fa04e", label: "Node.js" },
  html: { glyph: "language-html5", color: "#e34f26", label: "HTML" },
  css: { glyph: "language-css3", color: "#4d8ef7", label: "CSS" },
  json: { glyph: "code-json", color: "#cbcb41", label: "JSON" },
  sql: { glyph: "database", color: "#3fb950", label: "SQL" },
  database: { glyph: "database", color: "#3fb950", label: "Database" },
  bash: { glyph: "bash", color: "#6cc24a", label: "Bash" },
  shell: { glyph: "bash", color: "#6cc24a", label: "Shell" },
  powershell: { glyph: "powershell", color: "#5391d1", label: "PowerShell" },
  go: { glyph: "language-go", color: "#00add8", label: "Go" },
  java: { glyph: "language-java", color: "#f89820", label: "Java" },
  php: { glyph: "language-php", color: "#8892bf", label: "PHP" },
  csharp: { glyph: "language-csharp", color: "#c7c7cc", label: "C#" },
  cpp: { glyph: "language-cpp", color: "#5c9fd6", label: "C++" },
  markdown: { glyph: "language-markdown", color: "#7ea6c9", label: "Markdown" },
  git: { glyph: "git", color: "#f05032", label: "Git" },
  github: { glyph: "github", color: "#f4f4f5", label: "GitHub" },
  docker: { glyph: "docker", color: "#2496ed", label: "Docker" },
  backend: { glyph: "server", color: "#3fb950", label: "Backend" },
  frontend: { glyph: "react", color: "#61dafb", label: "Frontend" },
  general: { glyph: "forum-outline", color: "#a1a1aa", label: "Umum" },
  text: { glyph: "code-braces", color: "#a1a1aa", label: "Teks" },
};

export const getTechMeta = (tech?: string): TechMeta =>
  TECH_META[String(tech || "").trim().toLowerCase()] ?? DEFAULT_TECH;
