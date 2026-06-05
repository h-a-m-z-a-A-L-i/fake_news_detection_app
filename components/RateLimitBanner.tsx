import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import {
  formatRateLimitMessage,
  isRateLimitExhausted,
  isRateLimitLow,
  type RateStatus,
} from "@/lib/types";

type RateLimitBannerProps = {
  rateStatus: RateStatus;
};

export function RateLimitBanner({ rateStatus }: RateLimitBannerProps) {
  const exhausted = isRateLimitExhausted(rateStatus);
  const low = isRateLimitLow(rateStatus);

  if (!exhausted && !low) return null;

  const bg = exhausted ? "#fee2e2" : "#fef3c7";
  const border = exhausted ? "#fca5a5" : "#fcd34d";
  const fg = exhausted ? "#dc2626" : "#b45309";
  const icon = exhausted ? "alert-circle" : "clock";

  return (
    <View style={[styles.banner, { backgroundColor: bg, borderColor: border }]}>
      <Feather name={icon} size={16} color={fg} />
      <Text style={[styles.text, { color: fg }]}>{formatRateLimitMessage(rateStatus)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  text: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    lineHeight: 18,
  },
});
