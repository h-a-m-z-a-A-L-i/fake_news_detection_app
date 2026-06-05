import { Feather } from "@expo/vector-icons";
import { useAuth } from "@clerk/expo";
import { useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import {
  getListHistoryQueryKey,
  useAnalyzeArticle,
} from "@/lib/api-client-react";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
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
import {
  KeyboardAwareScrollViewCompat,
  type KeyboardAwareScrollRef,
} from "@/components/KeyboardAwareScrollViewCompat";
import { AnalyzeInputCard } from "@/components/AnalyzeInputCard";
import { ErrorBanner } from "@/components/ErrorBanner";
import { NetworkBanner } from "@/components/NetworkBanner";
import { RateLimitBanner } from "@/components/RateLimitBanner";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { useColors } from "@/hooks/useColors";
import {
  buildAnalyzeRequest,
  hasAnalyzeInput,
  type AnalyzeInputMode,
  validateAnalyzeInput,
} from "@/lib/analyze-input";
import {
  isRateLimitExhausted,
  type AnalysisResult,
  type RateStatus,
} from "@/lib/types";

export default function ScanScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { userId } = useAuth();
  const queryClient = useQueryClient();

  const [inputMode, setInputMode] = useState<AnalyzeInputMode>("url");
  const [articleText, setArticleText] = useState("");
  const [articleUrl, setArticleUrl] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [rateStatus, setRateStatus] = useState<RateStatus | null>(null);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const scrollRef = useRef<KeyboardAwareScrollRef>(null);
  const { isOnline, recheck } = useNetworkStatus();

  const { mutate, isPending } = useAnalyzeArticle({
    mutation: {
      onSuccess: (data) => {
        setAnalyzeError(null);
        setRateStatus(data.rateStatus ?? null);
        setResult(data);
        void queryClient.invalidateQueries({
          queryKey: getListHistoryQueryKey(userId),
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      },
      onError: (error: Error) => {
        setResult(null);
        setAnalyzeError(
          error.message || "Analysis failed. Check your connection and try again.",
        );
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      },
    },
  });

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 150);
    return () => clearTimeout(timer);
  }, [result]);

  const canAnalyze =
    isOnline &&
    hasAnalyzeInput(inputMode, articleText, articleUrl) &&
    !isPending &&
    !isRateLimitExhausted(rateStatus);

  function handleModeChange(mode: AnalyzeInputMode) {
    setInputMode(mode);
    setAnalyzeError(null);
    setResult(null);
    setRateStatus(null);
    if (mode === "url") {
      setArticleText("");
    } else {
      setArticleUrl("");
    }
  }

  function handleAnalyze() {
    if (!isOnline || isPending) return;

    const validationError = validateAnalyzeInput(inputMode, articleText, articleUrl);
    if (validationError) {
      setAnalyzeError(validationError);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }

    setAnalyzeError(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    mutate({
      data: buildAnalyzeRequest(inputMode, articleText, articleUrl),
    });
  }

  function handleClear() {
    setArticleText("");
    setArticleUrl("");
    setResult(null);
    setRateStatus(null);
    setAnalyzeError(null);
  }

  async function handleShareResult() {
    if (!result) return;
    await Share.share({ message: buildShareMessage(result) });
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <KeyboardAwareScrollViewCompat
      ref={scrollRef}
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.container,
        {
          paddingTop: topPad + 16,
          paddingBottom:
            Platform.OS === "web" ? 84 + 48 : insets.bottom + 120,
          flexGrow: 1,
        },
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator
      nestedScrollEnabled
    >
      {!isOnline ? <NetworkBanner onRetry={() => void recheck()} /> : null}

      {rateStatus ? <RateLimitBanner rateStatus={rateStatus} /> : null}

      {analyzeError ? (
        <ErrorBanner message={analyzeError} onDismiss={() => setAnalyzeError(null)} />
      ) : null}

      {/* Header */}
      <View style={styles.header}>
        <View
          style={[styles.iconCircle, { backgroundColor: colors.primary + "22" }]}
        >
          <Feather name="shield" size={26} color={colors.primary} />
        </View>
        <Text style={[styles.title, { color: colors.foreground }]}>
          Fake News Detector
        </Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          Paste article text or a link — powered by Gemini + live search
        </Text>
      </View>

      <AnalyzeInputCard
        mode={inputMode}
        onModeChange={handleModeChange}
        articleText={articleText}
        onArticleTextChange={setArticleText}
        articleUrl={articleUrl}
        onArticleUrlChange={setArticleUrl}
      />

      {/* Buttons */}
      <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [
            styles.analyzeBtn,
            {
              backgroundColor: colors.primary,
              opacity: pressed || !canAnalyze ? 0.6 : 1,
            },
          ]}
          onPress={handleAnalyze}
          disabled={!canAnalyze}
        >
          {isPending ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Feather
                name="search"
                size={18}
                color="#fff"
                style={{ marginRight: 8 }}
              />
              <Text style={styles.analyzeBtnText}>Analyze</Text>
            </>
          )}
        </Pressable>

        {(articleText.length > 0 || articleUrl.length > 0 || result !== null) && (
          <Pressable
            style={({ pressed }) => [
              styles.clearBtn,
              { borderColor: colors.border, opacity: pressed ? 0.6 : 1 },
            ]}
            onPress={handleClear}
          >
            <Feather name="x" size={16} color={colors.mutedForeground} />
          </Pressable>
        )}
      </View>

      {result !== null ? (
        <AnalysisResultView
          result={result}
          showShare
          onShare={() => void handleShareResult()}
        />
      ) : null}
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    gap: 16,
  },
  header: {
    alignItems: "center",
    paddingTop: 8,
    paddingBottom: 8,
    gap: 8,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
  },
  analyzeBtn: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  analyzeBtnText: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  clearBtn: {
    width: 52,
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
