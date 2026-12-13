import { useState } from "react";
import { useSSO } from "@clerk/expo";
import { useSignIn } from "@clerk/react/legacy";
import { Alert, Platform } from "react-native";

type SocialStrategy = "oauth_google" | "oauth_apple";

type ClerkError = {
  errors?: Array<{ message?: string; longMessage?: string }>;
};

const getAuthErrorMessage = (error: unknown) => {
  if (error && typeof error === "object" && "errors" in error) {
    const [first] = (error as ClerkError).errors ?? [];

    if (first?.longMessage || first?.message) {
      return first.longMessage ?? first.message ?? "";
    }
  }

  return error instanceof Error ? error.message : "";
};

export const useSocialAuth = () => {
  const [loadingStrategy, setLoadingStrategy] = useState<SocialStrategy | null>(null);
  const { startSSOFlow } = useSSO();
  const { signIn } = useSignIn();

  const handleSocialAuth = async (strategy: SocialStrategy) => {
    if (loadingStrategy) return;

    setLoadingStrategy(strategy);

    try {
      if (Platform.OS === "web") {
        if (!signIn) {
          throw new Error("Sign in is still loading. Please try again.");
        }

        await signIn.authenticateWithRedirect({
          strategy,
          redirectUrl: `${window.location.origin}/sso-callback`,
          redirectUrlComplete: "/",
        });

        // The browser navigates away; the callback route finishes the flow.
        return;
      }

      const result = await startSSOFlow({ strategy });

      if (result.createdSessionId && result.setActive) {
        await result.setActive({ session: result.createdSessionId });
        return;
      }

      if (result.authSessionResult?.type === "success") {
        Alert.alert(
          "Sign in incomplete",
          "The provider returned without a session. Please try again."
        );
      }
    } catch (error) {
      console.log("Error in social auth", error);

      const message = getAuthErrorMessage(error);

      if (/cancel/i.test(message)) return;

      const provider = strategy === "oauth_google" ? "Google" : "Apple";
      Alert.alert(
        "Sign in failed",
        message || `Could not continue with ${provider}. Please try again.`
      );
    } finally {
      setLoadingStrategy(null);
    }
  };

  return {
    isLoading: Boolean(loadingStrategy),
    loadingStrategy,
    handleSocialAuth,
  };
};
