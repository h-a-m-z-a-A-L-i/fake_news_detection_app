import { Feather } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import type { AnalyzeInputMode } from "@/lib/analyze-input";

type Props = {
  mode: AnalyzeInputMode;
  onModeChange: (mode: AnalyzeInputMode) => void;
  articleText: string;
  onArticleTextChange: (value: string) => void;
  articleUrl: string;
  onArticleUrlChange: (value: string) => void;
};

const MODES: Array<{
  id: AnalyzeInputMode;
  label: string;
  icon: keyof typeof Feather.glyphMap;
  hint: string;
}> = [
  {
    id: "url",
    label: "Article link",
    icon: "link",
    hint: "We fetch and verify the page using web search (one URL only).",
  },
  {
    id: "text",
    label: "Paste text",
    icon: "file-text",
    hint: "Paste the article body only — do not combine with a link.",
  },
];

export function AnalyzeInputCard({
  mode,
  onModeChange,
  articleText,
  onArticleTextChange,
  articleUrl,
  onArticleUrlChange,
}: Props) {
  const colors = useColors();
  const activeHint = MODES.find((m) => m.id === mode)?.hint ?? "";

  function selectMode(next: AnalyzeInputMode) {
    if (next === mode) return;
    onModeChange(next);
  }

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
        HOW DO YOU WANT TO VERIFY?
      </Text>

      <View style={[styles.segmentRow, { backgroundColor: colors.muted }]}>
        {MODES.map((item) => {
          const selected = mode === item.id;
          return (
            <Pressable
              key={item.id}
              style={[
                styles.segment,
                selected && {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
              onPress={() => selectMode(item.id)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
            >
              <Feather
                name={item.icon}
                size={16}
                color={selected ? colors.primary : colors.mutedForeground}
              />
              <Text
                style={[
                  styles.segmentLabel,
                  {
                    color: selected ? colors.foreground : colors.mutedForeground,
                  },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.hint, { color: colors.mutedForeground }]}>{activeHint}</Text>

      {mode === "url" ? (
        <View style={styles.fieldBlock}>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
            ARTICLE URL
          </Text>
          <TextInput
            style={[
              styles.urlInput,
              {
                backgroundColor: colors.muted,
                color: colors.foreground,
                borderColor: colors.border,
              },
            ]}
            placeholder="https://example.com/news/article"
            placeholderTextColor={colors.mutedForeground}
            keyboardType="url"
            autoCapitalize="none"
            autoCorrect={false}
            value={articleUrl}
            onChangeText={onArticleUrlChange}
          />
        </View>
      ) : (
        <View style={styles.fieldBlock}>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
            ARTICLE TEXT
          </Text>
          <TextInput
            style={[
              styles.textArea,
              {
                backgroundColor: colors.muted,
                color: colors.foreground,
                borderColor: colors.border,
              },
            ]}
            placeholder="Paste the full article or excerpt here..."
            placeholderTextColor={colors.mutedForeground}
            multiline
            numberOfLines={8}
            textAlignVertical="top"
            value={articleText}
            onChangeText={onArticleTextChange}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  fieldLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
  },
  segmentRow: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  segment: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "transparent",
  },
  segmentLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  hint: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  fieldBlock: {
    gap: 8,
  },
  textArea: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    minHeight: 160,
    lineHeight: 20,
  },
  urlInput: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    minHeight: 48,
  },
});
