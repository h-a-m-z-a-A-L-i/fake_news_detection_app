import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";

export default function PrivacyScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[styles.container, { paddingTop: topPad + 12, paddingBottom: 40 }]}
    >
      <Pressable style={styles.backRow} onPress={() => router.back()}>
        <Feather name="arrow-left" size={22} color={colors.foreground} />
        <Text style={[styles.backText, { color: colors.foreground }]}>Back</Text>
      </Pressable>

      <Text style={[styles.title, { color: colors.foreground }]}>Privacy Policy</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.body, { color: colors.foreground }]}>
          We collect account information through Clerk (email) to authenticate you. Article text
          and URLs you submit are sent to our analysis API to generate credibility results.
        </Text>
        <Text style={[styles.body, { color: colors.foreground }]}>
          Analysis history is stored on our servers and linked to your account. We do not sell
          your personal data. You may delete history items in the app or sign out at any time.
        </Text>
        <Text style={[styles.body, { color: colors.mutedForeground }]}>
          Contact your project administrator for data deletion requests related to your account.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, gap: 16 },
  backRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  backText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  title: { fontSize: 28, fontFamily: "Inter_700Bold" },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 12 },
  body: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 22 },
});
