import {
  differenceInHours,
  differenceInMinutes,
  differenceInSeconds,
  format,
  isThisYear,
} from "date-fns";
import { id as localeId } from "date-fns/locale";

export const formatRelativeTime = (value: string | Date) => {
  const date = new Date(value);
  const now = new Date();
  const seconds = differenceInSeconds(now, date);

  if (seconds < 60) return "baru saja";

  const minutes = differenceInMinutes(now, date);
  if (minutes < 60) return `${minutes} menit lalu`;

  const hours = differenceInHours(now, date);
  if (hours < 24) return `${hours} jam lalu`;

  return isThisYear(date)
    ? format(date, "d MMM", { locale: localeId })
    : format(date, "d MMM yyyy", { locale: localeId });
};

export const formatJoinedDate = (value: string | Date) =>
  format(new Date(value), "MMMM yyyy", { locale: localeId });

export const formatCount = (count: number) => {
  if (count < 1000) return `${count}`;
  if (count < 1_000_000) return `${(count / 1000).toFixed(count < 10_000 ? 1 : 0)}K`;
  return `${(count / 1_000_000).toFixed(1)}M`;
};

export const getDisplayName = (user?: {
  firstName?: string;
  lastName?: string;
  username?: string;
} | null) => {
  if (!user) return "Pengguna";
  const fullName = `${user.firstName || ""} ${user.lastName || ""}`.trim();
  return fullName || user.username || "Pengguna";
};

export const getInitials = (
  user?: { firstName?: string; lastName?: string; username?: string } | null
) => {
  if (!user) return "?";

  const first = user.firstName?.[0] || user.username?.[0] || "";
  const last = user.lastName?.[0] || "";

  return `${first}${last}`.toUpperCase() || "?";
};
