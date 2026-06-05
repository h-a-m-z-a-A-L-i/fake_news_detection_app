import { Feather } from "@expo/vector-icons";
import { useAuth } from "@clerk/expo";
import * as Haptics from "expo-haptics";
import { useRouter, type Href } from "expo-router";
import {
  useListHistory,
  useDeleteHistory,
  getListHistoryQueryKey,
} from "@/lib/api-client-react";
import { HistoryItem, formatReasonText, verdictColor, verdictLabel } from "@/lib/types";
import { useQueryClient } from "@tanstack/react-query";
import React from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";

function ScoreCircle({ score, verdict }: { score: number; verdict: string }) {
  const color = verdictColor(verdict as HistoryItem["verdict"]);
  return (
    <View style={[styles.scoreCircle, { borderColor: color }]}>
      <Text style={[styles.scoreCircleText, { color }]}>{score}</Text>
    </View>
  );
}

function HistoryCard({
  item,
  onPress,
  onDelete,
}: {
  item: HistoryItem;
  onPress: () => void;
  onDelete: (id: number) => void;
}) {
  const colors = useColors();

  const snippet = item.inputText
    ? item.inputText.length > 80
      ? item.inputText.slice(0, 80) + "..."
      : item.inputText
    : item.inputUrl
    ? item.inputUrl.length > 80
      ? item.inputUrl.slice(0, 80) + "..."
      : item.inputUrl
    : "No content";

  const date = item.createdAt ? new Date(item.createdAt) : new Date();
  const dateStr = date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const firstReason =
    item.reasons.length > 0
      ? formatReasonText(item.reasons[0])
      : item.explanation?.trim() || null;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.85 : 1 },
      ]}
    >
      <View style={styles.cardTop}>
        <ScoreCircle score={item.score} verdict={item.verdict} />

        <View style={styles.cardMeta}>
          <View style={styles.cardHeaderRow}>
            <Text style={[styles.verdictLabel, { color: verdictColor(item.verdict) }]}>
              {verdictLabel(item.verdict)}
            </Text>
            <Text style={[styles.dateText, { color: colors.mutedForeground }]}>{dateStr}</Text>
          </View>
          <Text style={[styles.snippet, { color: colors.mutedForeground }]} numberOfLines={2}>
            {snippet}
          </Text>
        </View>

        <Pressable
          style={({ pressed }) => [styles.deleteBtn, { opacity: pressed ? 0.5 : 1 }]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            onDelete(item.id);
          }}
          hitSlop={8}
        >
          <Feather name="trash-2" size={16} color={colors.destructive} />
        </Pressable>
      </View>

      {firstReason ? (
        <Text style={[styles.topReason, { color: colors.mutedForeground }]} numberOfLines={2}>
          {firstReason}
        </Text>
      ) : null}

      <View style={styles.viewDetailRow}>
        <Text style={[styles.viewDetailText, { color: colors.primary }]}>View details</Text>
        <Feather name="chevron-right" size={14} color={colors.primary} />
      </View>
    </Pressable>
  );
}

function EmptyState() {
  const colors = useColors();
  const router = useRouter();

  return (
    <View style={styles.emptyState}>
      <View style={[styles.emptyIcon, { backgroundColor: colors.muted }]}>
        <Feather name="clock" size={28} color={colors.mutedForeground} />
      </View>
      <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No analyses yet</Text>
      <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
        Articles you analyze will appear here
      </Text>
      <Pressable
        style={[styles.emptyBtn, { backgroundColor: colors.primary }]}
        onPress={() => router.push("/(tabs)")}
      >
        <Text style={styles.emptyBtnText}>Analyze an article</Text>
      </Pressable>
    </View>
  );
}

export default function HistoryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { userId } = useAuth();

  const { data, isLoading, isRefetching, refetch, isError, error } =
    useListHistory(userId);
  const { mutate: deleteItem } = useDeleteHistory({
    mutation: {
      onSuccess: () => {
        void queryClient.invalidateQueries({
          queryKey: getListHistoryQueryKey(userId),
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      },
      onError: (err) => {
        Alert.alert("Could not delete", err.message || "This item may already be gone.");
      },
    },
  });

  const items = (data?.items ?? []) as HistoryItem[];

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 84 + 16 : insets.bottom + 96;

  function confirmDelete(id: number) {
    Alert.alert(
      "Delete analysis?",
      "This will permanently remove this item from your history.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteItem({ id }),
        },
      ],
    );
  }

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      data={items}
      keyExtractor={(item) => String(item.id)}
      renderItem={({ item }) => (
        <HistoryCard
          item={item}
          onPress={() => router.push(`/(tabs)/history/${item.id}` as Href)}
          onDelete={confirmDelete}
        />
      )}
      contentContainerStyle={[styles.listContent, { paddingTop: topPad + 16, paddingBottom: bottomPad }]}
      scrollEnabled={!!items.length}
      ListHeaderComponent={
        <View>
          <Text style={[styles.pageTitle, { color: colors.foreground }]}>History</Text>
          {isError ? (
            <Text style={[styles.listError, { color: colors.destructive }]}>
              {error?.message ?? "Could not load history."}
            </Text>
          ) : null}
        </View>
      }
      ListEmptyComponent={<EmptyState />}
      ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={() => refetch()}
          tintColor={colors.primary}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: {
    paddingHorizontal: 20,
    flexGrow: 1,
  },
  pageTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
    marginBottom: 16,
  },
  listError: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginBottom: 12,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  scoreCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2.5,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  scoreCircleText: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
  },
  cardMeta: {
    flex: 1,
    gap: 4,
  },
  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  verdictLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  dateText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  snippet: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  deleteBtn: {
    padding: 4,
    flexShrink: 0,
  },
  topReason: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    fontStyle: "italic",
    paddingLeft: 60,
  },
  viewDetailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingLeft: 60,
  },
  viewDetailText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 60,
    gap: 12,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  emptyBtn: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  emptyBtnText: {
    color: "#fff",
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
});
