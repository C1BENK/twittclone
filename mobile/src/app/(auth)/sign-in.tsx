import { Image } from "expo-image";
import * as Linking from "expo-linking";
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
          </View>

          <Text style={styles.headline}>Devora</Text>
          <Text style={styles.subhead}>
            Ruang untuk programmer belajar, berbagi kode, dan cari partner proyek.
          </Text>
        </View>

        <View style={styles.actions}>
          <Pressable
            onPress={() => handleSocialAuth("oauth_google")}
            disabled={isLoading}
            accessibilityRole="button"
            accessibilityLabel="Masuk dengan Google"
            accessibilityState={{ disabled: isLoading, busy: loadingStrategy === "oauth_google" }}
            style={({ pressed }) => [
              styles.socialButton,
              pressed && styles.pressed,
            ]}
          >
            {loadingStrategy === "oauth_google" ? (
              <ActivityIndicator color={colors.onAccent} />
            ) : (
              <>
                <Image
                  source={require("../../../assets/images/google.png")}
                  style={styles.brandIcon}
                  contentFit="contain"
                />
                <Text style={styles.socialText}>Lanjut dengan Google</Text>
              </>
            )}
          </Pressable>

          <Pressable
            onPress={() => handleSocialAuth("oauth_apple")}
            disabled={isLoading}
            accessibilityRole="button"
            accessibilityLabel="Masuk dengan Apple"
            accessibilityState={{ disabled: isLoading, busy: loadingStrategy === "oauth_apple" }}
            style={({ pressed }) => [
              styles.socialButton,
              pressed && styles.pressed,
            ]}
          >
            {loadingStrategy === "oauth_apple" ? (
              <ActivityIndicator color={colors.onAccent} />
            ) : (
              <>
                <Image
                  source={require("../../../assets/images/apple.png")}
                  style={styles.brandIcon}
                  contentFit="contain"
                />
                <Text style={styles.socialText}>Lanjut dengan Apple</Text>
              </>
            )}
          </Pressable>

          <Text style={styles.legal}>
            Dengan lanjut, kamu setuju pakai Devora sesuai aturan komunitas. Email dan nama dari
            akun Google atau Apple cuma dipakai buat bikin profilmu.
          </Text>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Belum punya akun? Masuk sekali klik lewat Google atau Apple, akunnya langsung jadi.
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
    alignSelf: "center",
    width: "100%",
    maxWidth: 420,
    marginBottom: 24,
  },
  image: {
    width: "100%",
    aspectRatio: 1226 / 1081,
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
    borderRadius: radii.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.blue,
  },
  brandIcon: {
    width: 20,
    height: 20,
  },
  socialText: {
    color: colors.onAccent,
    fontSize: 15,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.85,
  },
  legal: {
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
  footer: {
    marginTop: 28,
    paddingTop: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  footerText: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
  },
  poweredBy: {
    alignSelf: "center",
    marginTop: 12,
  },
  poweredByText: {
    color: colors.textMuted,
    fontSize: 12,
  },
  poweredByLink: {
    color: colors.blue,
    textDecorationLine: "underline",
  },
});
