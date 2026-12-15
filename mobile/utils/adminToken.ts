import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

// Storage for the hidden admin session token (separate from Clerk).
const ADMIN_TOKEN_KEY = "admin_token";

export const getAdminToken = async (): Promise<string | null> => {
  try {
    if (Platform.OS === "web") {
      return globalThis.localStorage?.getItem(ADMIN_TOKEN_KEY) ?? null;
    }

    return await SecureStore.getItemAsync(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setAdminToken = async (token: string) => {
  if (Platform.OS === "web") {
    globalThis.localStorage?.setItem(ADMIN_TOKEN_KEY, token);
    return;
  }

  await SecureStore.setItemAsync(ADMIN_TOKEN_KEY, token);
};

export const clearAdminToken = async () => {
  try {
    if (Platform.OS === "web") {
      globalThis.localStorage?.removeItem(ADMIN_TOKEN_KEY);
      return;
    }

    await SecureStore.deleteItemAsync(ADMIN_TOKEN_KEY);
  } catch {
    // Ignore storage errors during sign-out.
  }
};
