import { Feather } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";

type NetworkBannerProps = {
  onRetry?: () => void;
};

export function NetworkBanner({ onRetry }: NetworkBannerProps) {
  const colors = useColors();

  return (
    <View style={[styles.banner, { backgroundColor: "#fef3c7", borderColor: "#fcd34d" }]}>
      <Feather name="wifi-off" size={16} color="#b45309" />
      <Text style={[styles.text, { color: "#92400e" }]}>
        No internet connection. Some features may not work.
      </Text>
      {onRetry ? (
        <Pressable onPress={onRetry} hitSlop={8}>
          <Text style={[styles.retry, { color: colors.primary }]}>Retry</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 12,
  },
  text: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  retry: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
});
