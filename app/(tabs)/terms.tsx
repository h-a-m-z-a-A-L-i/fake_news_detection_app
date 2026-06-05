import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";

export default function TermsScreen() {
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

      <Text style={[styles.title, { color: colors.foreground }]}>Terms of Service</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.body, { color: colors.foreground }]}>
          Fake News Detector is provided for educational and informational purposes. Analysis
          results are automated estimates, not legal or journalistic fact-checking verdicts.
        </Text>
        <Text style={[styles.body, { color: colors.foreground }]}>
          You are responsible for how you use the app and for verifying important claims through
          reputable sources. Do not rely solely on this tool for decisions that affect health,
          safety, finances, or public action.
        </Text>
        <Text style={[styles.body, { color: colors.mutedForeground }]}>
          We may update these terms as the project evolves. Continued use of the app constitutes
          acceptance of the current terms.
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
