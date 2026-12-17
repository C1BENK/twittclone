import { Image } from "expo-image";
import * as Linking from "expo-linking";
import { LinearGradient } from "expo-linear-gradient";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import DevoraLogo from "../../components/DevoraLogo";
import { colors, radii } from "../../constants/theme";
import { useSocialAuth } from "../../../hooks/useSocialAuth";

export default function AuthScreen() {
  const insets = useSafeAreaInsets();
  const { handleSocialAuth, isLoading, loadingStrategy } = useSocialAuth();

  const openPoweredBy = () => {
    Linking.openURL("https://c1benk.is-a.dev").catch(() => {});
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.logoRow}>
          <DevoraLogo size={38} />
        </View>

        <View style={styles.hero}>
          <View style={styles.imageWrap}>
            <Image
              source={require("../../../assets/images/auth2.png")}
              style={styles.image}
              contentFit="contain"
            />
            <LinearGradient
              colors={["transparent", "rgba(0,0,0,0.75)"]}
              style={StyleSheet.absoluteFill}
            />
          </View>

          <Text style={styles.headline}>Devora</Text>
          <Text style={styles.subhead}>Komunitas programmer untuk belajar, berbagi kode, dan berkolaborasi.</Text>
        </View>

        <View style={styles.actions}>
          <Pressable
            onPress={() => handleSocialAuth("oauth_google")}
            disabled={isLoading}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.socialButton,
              styles.googleButton,
              pressed && styles.pressed,
            ]}
          >
            {loadingStrategy === "oauth_google" ? (
              <ActivityIndicator color={colors.black} />
            ) : (
              <>
                <Image
                  source={require("../../../assets/images/google.png")}
                  style={styles.brandIcon}
                  contentFit="contain"
                />
                <Text style={styles.googleText}>Continue with Google</Text>
              </>
            )}
          </Pressable>

          <Pressable
            onPress={() => handleSocialAuth("oauth_apple")}
            disabled={isLoading}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.socialButton,
              styles.appleButton,
              pressed && styles.pressed,
            ]}
          >
            {loadingStrategy === "oauth_apple" ? (
              <ActivityIndicator color={colors.black} />
            ) : (
              <>
                <Image
                  source={require("../../../assets/images/apple.png")}
                  style={styles.brandIcon}
                  contentFit="contain"
                />
                <Text style={styles.appleText}>Continue with Apple</Text>
              </>
            )}
          </Pressable>

          <Text style={styles.legal}>
            By continuing, you agree to our{" "}
            <Text style={styles.legalLink}>Terms of Service</Text> and{" "}
            <Text style={styles.legalLink}>Privacy Policy</Text>, including Cookie Use.
          </Text>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            <Text style={styles.footerMuted}>Baru di Devora? </Text>
            Daftar dengan Google atau Apple untuk mulai.
          </Text>
          <Pressable
            onPress={openPoweredBy}
            hitSlop={8}
            accessibilityRole="link"
            accessibilityLabel="Powered by cibenk"
            style={({ pressed }) => [styles.poweredBy, pressed && styles.pressed]}
          >
            <Text style={styles.poweredByText}>
              Powered by <Text style={styles.poweredByLink}>cibenk</Text>
            </Text>
          </Pressable>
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
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  logoRow: {
    alignItems: "center",
    marginBottom: 16,
  },
  hero: {
    flex: 1,
    justifyContent: "center",
    minHeight: 330,
  },
  imageWrap: {
    borderRadius: radii.xl,
    overflow: "hidden",
    backgroundColor: colors.surfaceElevated,
    marginBottom: 24,
  },
  image: {
    width: "100%",
    height: 240,
  },
  headline: {
    color: colors.text,
    fontSize: 34,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  subhead: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "700",
    marginTop: 14,
  },
  actions: {
    gap: 12,
    marginTop: 8,
  },
  socialButton: {
    height: 48,
    borderRadius: radii.full,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  brandIcon: {
    width: 20,
    height: 20,
  },
  googleButton: {
    backgroundColor: colors.white,
  },
  appleButton: {
    backgroundColor: colors.white,
  },
  googleText: {
    color: "#111",
    fontSize: 15,
    fontWeight: "700",
  },
  appleText: {
    color: "#111",
    fontSize: 15,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.85,
  },
  legal: {
    color: colors.textSecondary,
    fontSize: 11,
    lineHeight: 15,
    marginTop: 4,
  },
  legalLink: {
    color: colors.blue,
  },
  footer: {
    marginTop: 28,
    paddingTop: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  footerText: {
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: "center",
    lineHeight: 19,
  },
  footerMuted: {
    color: colors.textSecondary,
  },
  poweredBy: {
    alignSelf: "center",
    marginTop: 12,
  },
  poweredByText: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  poweredByLink: {
    color: colors.blue,
    textDecorationLine: "underline",
  },
});
