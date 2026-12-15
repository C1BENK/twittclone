import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

// Storage for the hidden admin session token (separate from Clerk).
const ADMIN_TOKEN_KEY = "admin_token";

type AdminTokenListener = (token: string | null) => void;

const listeners = new Set<AdminTokenListener>();

export const subscribeAdminToken = (listener: AdminTokenListener) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

const notifyAdminTokenListeners = (token: string | null) => {
  listeners.forEach((listener) => {
    try {
      listener(token);
    } catch {
      // Ignore listener errors.
    }
  });
};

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
  } else {
    await SecureStore.setItemAsync(ADMIN_TOKEN_KEY, token);
  }

  notifyAdminTokenListeners(token);
};

export const clearAdminToken = async () => {
  try {
    if (Platform.OS === "web") {
      globalThis.localStorage?.removeItem(ADMIN_TOKEN_KEY);
    } else {
      await SecureStore.deleteItemAsync(ADMIN_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors during sign-out.
  } finally {
    notifyAdminTokenListeners(null);
  }
};
