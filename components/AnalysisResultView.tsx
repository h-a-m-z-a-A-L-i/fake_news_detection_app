import { Feather } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import { RateLimitBanner } from "@/components/RateLimitBanner";
import {
  type AnalysisReason,
  type AnalysisResult,
  type AnalysisVerdict,
  normalizeReasons,
  verdictLabel,
} from "@/lib/types";

function VerdictBadge({ verdict }: { verdict: AnalysisVerdict }) {
  const labels: Record<AnalysisVerdict, string> = {
    credible: "CREDIBLE",
    suspicious: "SUSPICIOUS",
    fake: "LIKELY FAKE",
  };
  const bgColors: Record<AnalysisVerdict, string> = {
    credible: "#16a34a",
    suspicious: "#d97706",
    fake: "#dc2626",
  };
  return (
    <View style={[styles.badge, { backgroundColor: bgColors[verdict] }]}>
      <Text style={styles.badgeText}>{labels[verdict]}</Text>
    </View>
  );
}

function ScoreBar({ score }: { score: number }) {
  const colors = useColors();
  const barColor = score < 35 ? "#22c55e" : score < 65 ? "#f59e0b" : "#ef4444";

  return (
    <View style={styles.scoreSection}>
      <View style={styles.scoreRow}>
        <Text style={[styles.scoreLabel, { color: colors.mutedForeground }]}>
          Fake probability
        </Text>
        <Text style={[styles.scoreValue, { color: barColor }]}>{score}%</Text>
      </View>
      <View style={[styles.barTrack, { backgroundColor: colors.muted }]}>
        <View
          style={[
            styles.barFill,
            { width: `${Math.min(100, Math.max(0, score))}%` as unknown as number, backgroundColor: barColor },
          ]}
        />
      </View>
    </View>
  );
}

function reasonIconName(type: AnalysisReason["type"]): keyof typeof Feather.glyphMap {
  if (type === "good") return "check-circle";
  if (type === "bad") return "alert-circle";
  return "info";
}

function reasonColors(type: AnalysisReason["type"], colors: ReturnType<typeof useColors>) {
  if (type === "good") return { bg: "#16a34a18", fg: "#16a34a" };
  if (type === "bad") return { bg: "#dc262618", fg: "#dc2626" };
  return { bg: colors.muted + "44", fg: colors.foreground };
}

type Props = {
  result: AnalysisResult;
  title?: string;
  showShare?: boolean;
  onShare?: () => void;
};

export function AnalysisResultView({
  result,
  title = "Analysis Result",
  showShare = false,
  onShare,
}: Props) {
  const colors = useColors();
  const reasons = normalizeReasons(result.reasons);
  const explanation = result.explanation?.trim();

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.foreground }]}>{title}</Text>
        <VerdictBadge verdict={result.verdict} />
      </View>

      <ScoreBar score={result.score} />

      {explanation ? (
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            SUMMARY
          </Text>
          <View style={[styles.explanationBox, { backgroundColor: colors.muted + "55" }]}>
            <Text style={[styles.explanationText, { color: colors.foreground }]}>
              {explanation}
            </Text>
          </View>
        </View>
      ) : null}

      {reasons.length > 0 ? (
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            SIGNALS DETECTED ({reasons.length})
          </Text>
          {reasons.map((reason, index) => {
            const palette = reasonColors(reason.type, colors);
            return (
              <View
                key={`${index}-${reason.body.slice(0, 24)}`}
                style={[styles.reasonRow, { backgroundColor: palette.bg }]}
              >
                <Feather
                  name={reasonIconName(reason.type)}
                  size={18}
                  color={palette.fg}
                  style={styles.reasonFeather}
                />
                <Text
                  style={[styles.reasonText, { color: palette.fg }]}
                  selectable
                >
                  {reason.body}
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}

      {result.rateStatus ? <RateLimitBanner rateStatus={result.rateStatus} /> : null}

      {showShare && onShare ? (
        <Pressable
          style={[styles.shareBtn, { backgroundColor: colors.primary }]}
          onPress={onShare}
        >
          <Feather name="share-2" size={18} color="#fff" />
          <Text style={styles.shareBtnText}>Share result</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function buildShareMessage(result: AnalysisResult): string {
  const reasons = normalizeReasons(result.reasons);
  const lines = [
    "Fake News Detector Analysis",
    `Verdict: ${verdictLabel(result.verdict)}`,
    `Fake probability: ${result.score}%`,
    ...(result.explanation?.trim() ? [`Summary: ${result.explanation.trim()}`] : []),
    ...(result.inputText ? [`Text: ${result.inputText}`] : []),
    ...(result.inputUrl ? [`URL: ${result.inputUrl}`] : []),
    ...(reasons.length
      ? ["Signals:", ...reasons.map((r, i) => `${i + 1}. ${r.body}`)]
      : []),
  ];
  return lines.join("\n");
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    flex: 1,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    flexShrink: 0,
  },
  badgeText: {
    color: "#fff",
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
  scoreSection: {
    gap: 8,
  },
  scoreRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  scoreLabel: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  scoreValue: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
  },
  barFill: {
    height: 8,
    borderRadius: 4,
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
  },
  explanationBox: {
    padding: 12,
    borderRadius: 10,
  },
  explanationText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 22,
  },
  reasonRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 12,
    borderRadius: 10,
  },
  reasonFeather: {
    marginTop: 2,
    flexShrink: 0,
  },
  reasonText: {
    flex: 1,
    flexShrink: 1,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 22,
  },
  shareBtn: {
    height: 44,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  shareBtnText: {
    color: "#fff",
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
});
