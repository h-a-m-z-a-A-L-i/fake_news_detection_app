import { Feather } from "@expo/vector-icons";
import { useAuth, useClerk, useSignUp } from "@clerk/expo";
import * as Haptics from "expo-haptics";
import { Link, useRouter, type Href } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { APP_HOME, clerkErrorMessage, completeAuthSession } from "@/lib/auth-routing";

export default function SignUpScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const clerk = useClerk();
  const { isSignedIn } = useAuth();
  const { signUp, errors, fetchStatus } = useSignUp();

  useEffect(() => {
    if (isSignedIn) {
      router.replace(APP_HOME);
    }
  }, [isSignedIn, router]);
  const formErrors = errors as any;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [verifyCode, setVerifyCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const isLoading = fetchStatus === "fetching";

  const handleSignUp = async () => {
    if (!email.trim() || !password) return;
    setLocalError(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const { error } = await signUp.password({
      emailAddress: email.trim(),
      password,
    });
    if (error) {
      setLocalError(clerkErrorMessage(error, "Could not create account."));
      return;
    }
    const { error: sendError } = await signUp.verifications.sendEmailCode();
    if (sendError) {
      setLocalError(clerkErrorMessage(sendError, "Could not send verification code."));
    }
  };

  const handleVerify = async () => {
    if (!verifyCode.trim()) return;
    setLocalError(null);

    const { error } = await signUp.verifications.verifyEmailCode({
      code: verifyCode.trim(),
    });
    if (error) {
      setLocalError(clerkErrorMessage(error, "Invalid verification code."));
      return;
    }

    if (signUp.status === "complete" || signUp.createdSessionId) {
      const finalizeError = await completeAuthSession(signUp, clerk, router);
      if (finalizeError) {
        setLocalError(finalizeError);
      }
    } else {
      setLocalError(`Verification incomplete (step: ${signUp.status ?? "unknown"}).`);
    }
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  // Email verification step
  if (
    signUp.status === "missing_requirements" &&
    signUp.unverifiedFields.includes("email_address") &&
    signUp.missingFields.length === 0
  ) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={[
          styles.container,
          { paddingTop: topPad + 24, paddingBottom: bottomPad + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={[styles.iconCircle, { backgroundColor: colors.primary + "22" }]}>
            <Feather name="mail" size={28} color={colors.primary} />
          </View>
          <Text style={[styles.title, { color: colors.foreground }]}>Verify your email</Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            We sent a 6-digit code to{"\n"}{email}
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <TextInput
            style={[styles.input, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border, textAlign: "center", fontSize: 22, letterSpacing: 8 }]}
            placeholder="------"
            placeholderTextColor={colors.mutedForeground}
            value={verifyCode}
            onChangeText={setVerifyCode}
            keyboardType="numeric"
            maxLength={6}
          />
          {formErrors.fields?.code && (
            <Text style={styles.errorText}>{formErrors.fields.code.message}</Text>
          )}
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.primaryBtn,
            { backgroundColor: colors.primary, opacity: pressed || verifyCode.length < 6 || isLoading ? 0.6 : 1 },
          ]}
          onPress={handleVerify}
          disabled={verifyCode.length < 6 || isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.primaryBtnText}>Verify & Continue</Text>
          )}
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.textBtn, { opacity: pressed ? 0.5 : 1 }]}
          onPress={() => signUp.verifications.sendEmailCode()}
        >
          <Text style={[styles.textBtnText, { color: colors.primary }]}>Resend code</Text>
        </Pressable>

        {/* Required for sign-up bot protection */}
        <View nativeID="clerk-captcha" />
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.container,
        { paddingTop: topPad + 24, paddingBottom: bottomPad + 24 },
      ]}
      keyboardShouldPersistTaps="handled"
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={[styles.iconCircle, { backgroundColor: colors.primary + "22" }]}>
          <Feather name="user-plus" size={28} color={colors.primary} />
        </View>
        <Text style={[styles.title, { color: colors.foreground }]}>Create account</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          Start detecting fake news today
        </Text>
      </View>

      {/* Form card */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>EMAIL</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
            placeholder="you@example.com"
            placeholderTextColor={colors.mutedForeground}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {formErrors.fields?.emailAddress && (
            <Text style={styles.errorText}>{formErrors.fields.emailAddress.message}</Text>
          )}
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>PASSWORD</Text>
          <View style={styles.passwordRow}>
            <TextInput
              style={[styles.input, styles.passwordInput, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
              placeholder="Choose a password"
              placeholderTextColor={colors.mutedForeground}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
            />
            <Pressable
              style={[styles.eyeBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
              onPress={() => setShowPassword((v) => !v)}
            >
              <Feather name={showPassword ? "eye-off" : "eye"} size={18} color={colors.mutedForeground} />
            </Pressable>
          </View>
          {formErrors.fields?.password && (
            <Text style={styles.errorText}>{formErrors.fields.password.message}</Text>
          )}
        </View>
      </View>

      {/* Global error */}
      {(localError || formErrors.global) && (
        <View style={[styles.errorBanner, { backgroundColor: "#fee2e2", borderColor: "#fca5a5" }]}>
          <Feather name="alert-circle" size={15} color="#dc2626" />
          <Text style={[styles.errorBannerText, { color: "#dc2626" }]}>
            {localError ?? formErrors.global?.message}
          </Text>
        </View>
      )}

      <Pressable
        style={({ pressed }) => [
          styles.primaryBtn,
          { backgroundColor: colors.primary, opacity: pressed || !email || !password || isLoading ? 0.6 : 1 },
        ]}
        onPress={handleSignUp}
        disabled={!email || !password || isLoading}
      >
        {isLoading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.primaryBtnText}>Create account</Text>
        )}
      </Pressable>

      <View style={styles.switchRow}>
        <Text style={[styles.switchText, { color: colors.mutedForeground }]}>
          Already have an account?{" "}
        </Text>
        <Link href="/(auth)/sign-in" asChild>
          <Pressable>
            <Text style={[styles.switchLink, { color: colors.primary }]}>Sign in</Text>
          </Pressable>
        </Link>
      </View>

      {/* Required for bot sign-up protection */}
      <View nativeID="clerk-captcha" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 24,
    gap: 16,
    flexGrow: 1,
  },
  header: {
    alignItems: "center",
    gap: 10,
    paddingTop: 16,
    paddingBottom: 8,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  fieldGroup: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
  },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  passwordRow: {
    flexDirection: "row",
    gap: 8,
  },
  passwordInput: {
    flex: 1,
  },
  eyeBtn: {
    width: 48,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  divider: {
    height: 1,
  },
  errorText: {
    color: "#dc2626",
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  errorBannerText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
  primaryBtn: {
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  textBtn: {
    alignItems: "center",
    paddingVertical: 8,
  },
  textBtnText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 4,
  },
  switchText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  switchLink: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
});
