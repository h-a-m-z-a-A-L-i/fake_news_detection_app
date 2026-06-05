import { Feather } from "@expo/vector-icons";
import { useAuth } from "@clerk/expo";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useListHistory } from "@/lib/api-client-react";
import { HistoryItem } from "@/lib/types";
import React from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  AnalysisResultView,
  buildShareMessage,
} from "@/components/AnalysisResultView";
import { useColors } from "@/hooks/useColors";

export default function HistoryDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useAuth();
  const { data, isLoading } = useListHistory(userId);

  const item = (data?.items ?? []).find(
    (entry) => String(entry.id) === String(id),
  ) as HistoryItem | undefined;

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 84 + 48 : insets.bottom + 48;

  async function handleShare() {
    if (!item) return;
    await Share.share({ message: buildShareMessage(item) });
  }

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (!item) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background, padding: 24 }]}>
        <Text style={[styles.missingTitle, { color: colors.foreground }]}>
          Analysis not found
        </Text>
        <Pressable
          style={[styles.backBtn, { backgroundColor: colors.primary }]}
          onPress={() => router.back()}
        >
          <Text style={styles.backBtnText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const dateStr = item.createdAt
    ? new Date(item.createdAt).toLocaleString()
    : null;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.container,
        { paddingTop: topPad + 12, paddingBottom: bottomPad, flexGrow: 1 },
      ]}
      showsVerticalScrollIndicator
    >
      <Pressable style={styles.navRow} onPress={() => router.back()}>
        <Feather name="arrow-left" size={22} color={colors.foreground} />
        <Text style={[styles.navText, { color: colors.foreground }]}>Back</Text>
      </Pressable>

      {dateStr ? (
        <Text style={[styles.date, { color: colors.mutedForeground }]}>{dateStr}</Text>
      ) : null}

      {item.inputText ? (
        <View style={[styles.inputCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>
            ARTICLE TEXT
          </Text>
          <Text style={[styles.inputBody, { color: colors.foreground }]} selectable>
            {item.inputText}
          </Text>
        </View>
      ) : null}

      {item.inputUrl ? (
        <View style={[styles.inputCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>
            ARTICLE URL
          </Text>
          <Text style={[styles.inputBody, { color: colors.primary }]} selectable>
            {item.inputUrl}
          </Text>
        </View>
      ) : null}

      <AnalysisResultView
        result={item}
        title="Analysis Details"
        showShare
        onShare={() => void handleShare()}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  container: {
    paddingHorizontal: 20,
    gap: 16,
  },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  navText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  date: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  inputCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  inputLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
  },
  inputBody: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 22,
  },
  missingTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  backBtn: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  backBtnText: {
    color: "#fff",
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
});
