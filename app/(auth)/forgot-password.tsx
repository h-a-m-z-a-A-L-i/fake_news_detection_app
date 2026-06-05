import { Feather } from "@expo/vector-icons";
import { useClerk, useSignIn } from "@clerk/expo";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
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
import {
  clerkErrorMessage,
  completeAuthSession,
  resetSignInAttempt,
  SIGN_IN_ROUTE,
} from "@/lib/auth-routing";

type Step = "email" | "code" | "password";

export default function ForgotPasswordScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const clerk = useClerk();
  const { signIn, errors, fetchStatus } = useSignIn();
  const formErrors = errors as unknown as {
    global?: { message?: string };
    fields?: Record<string, { message?: string }>;
  };

  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const isLoading = fetchStatus === "fetching";

  function resetForm() {
    setStep("email");
    setCode("");
    setPassword("");
    setLocalError(null);
  }

  async function goToSignIn() {
    resetForm();
    await resetSignInAttempt(signIn);
    router.replace(SIGN_IN_ROUTE);
  }

  async function handleSendCode() {
    if (!email.trim()) return;
    setLocalError(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    await resetSignInAttempt(signIn);

    const { error: createError } = await signIn.create({
      identifier: email.trim(),
    });
    if (createError) {
      setLocalError(clerkErrorMessage(createError, "Could not start password reset."));
      return;
    }

    const { error: sendError } = await signIn.resetPasswordEmailCode.sendCode();
    if (sendError) {
      setLocalError(clerkErrorMessage(sendError, "Could not send reset code."));
      return;
    }

    setStep("code");
  }

  async function handleVerifyCode() {
    if (!code.trim()) return;
    setLocalError(null);

    const { error } = await signIn.resetPasswordEmailCode.verifyCode({
      code: code.trim(),
    });
    if (error) {
      setLocalError(clerkErrorMessage(error, "Invalid code."));
      return;
    }

    if (signIn.status !== "needs_new_password") {
      setLocalError(
        clerkErrorMessage(
          null,
          `Unexpected step after code (status: ${signIn.status ?? "unknown"}). Try sending a new code.`,
        ),
      );
      return;
    }

    setStep("password");
  }

  async function handleSetPassword() {
    if (!password) return;
    setLocalError(null);

    const { error: submitError } = await signIn.resetPasswordEmailCode.submitPassword({
      password,
    });
    if (submitError) {
      setLocalError(clerkErrorMessage(submitError, "Could not update password."));
      return;
    }

    if (signIn.status === "complete" || signIn.createdSessionId) {
      const finalizeError = await completeAuthSession(signIn, clerk, router);
      if (finalizeError) {
        setLocalError(finalizeError);
      }
      return;
    }

    setLocalError(
      clerkErrorMessage(
        null,
        `Password was not applied (status: ${signIn.status ?? "unknown"}). Try again.`,
      ),
    );
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const primaryDisabled =
    isLoading ||
    (step === "email" && !email.trim()) ||
    (step === "code" && !code.trim()) ||
    (step === "password" && !password);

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
          <Feather name="key" size={28} color={colors.primary} />
        </View>
        <Text style={[styles.title, { color: colors.foreground }]}>Reset password</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          {step === "email"
            ? "We will email you a reset code"
            : step === "code"
              ? `Enter the code sent to ${email}`
              : "Choose a new password"}
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {step === "email" ? (
          <>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>EMAIL</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.muted,
                  color: colors.foreground,
                  borderColor: colors.border,
                },
              ]}
              placeholder="you@example.com"
              placeholderTextColor={colors.mutedForeground}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            {formErrors.fields?.identifier ? (
              <Text style={styles.errorText}>{formErrors.fields.identifier.message}</Text>
            ) : null}
          </>
        ) : null}

        {step === "code" ? (
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.muted,
                color: colors.foreground,
                borderColor: colors.border,
              },
            ]}
            placeholder="6-digit code"
            placeholderTextColor={colors.mutedForeground}
            value={code}
            onChangeText={setCode}
            keyboardType="numeric"
            maxLength={6}
            textAlign="center"
          />
        ) : null}

        {step === "password" ? (
          <View style={styles.passwordRow}>
            <TextInput
              style={[
                styles.input,
                styles.passwordInput,
                {
                  backgroundColor: colors.muted,
                  color: colors.foreground,
                  borderColor: colors.border,
                },
              ]}
              placeholder="New password"
              placeholderTextColor={colors.mutedForeground}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
            />
            <Pressable
              style={[styles.eyeBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
              onPress={() => setShowPassword((v) => !v)}
            >
              <Feather
                name={showPassword ? "eye-off" : "eye"}
                size={18}
                color={colors.mutedForeground}
              />
            </Pressable>
          </View>
        ) : null}
      </View>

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
          {
            backgroundColor: colors.primary,
            opacity: pressed || primaryDisabled ? 0.6 : 1,
          },
        ]}
        onPress={() => {
          if (step === "email") void handleSendCode();
          else if (step === "code") void handleVerifyCode();
          else void handleSetPassword();
        }}
        disabled={primaryDisabled}
      >
        {isLoading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.primaryBtnText}>
            {step === "email" ? "Send reset code" : step === "code" ? "Verify code" : "Save password"}
          </Text>
        )}
      </Pressable>

      {step !== "email" ? (
        <Pressable
          style={({ pressed }) => [styles.textBtn, { opacity: pressed ? 0.5 : 1 }]}
          onPress={() => {
            if (step === "code") {
              void handleSendCode();
            } else {
              setStep("code");
              setLocalError(null);
            }
          }}
          disabled={isLoading}
        >
          <Text style={[styles.textBtnText, { color: colors.primary }]}>
            {step === "code" ? "Resend code" : "Back to code step"}
          </Text>
        </Pressable>
      ) : null}

      <Pressable
        style={({ pressed }) => [styles.textBtn, { opacity: pressed ? 0.5 : 1 }]}
        onPress={() => void goToSignIn()}
      >
        <Text style={[styles.textBtnText, { color: colors.primary }]}>Back to sign in</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 24, gap: 16, flexGrow: 1 },
  header: { alignItems: "center", gap: 10, paddingTop: 16, paddingBottom: 8 },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },
  subtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 14 },
  fieldLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  passwordRow: { flexDirection: "row", gap: 8 },
  passwordInput: { flex: 1 },
  eyeBtn: {
    width: 48,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  errorText: { color: "#dc2626", fontSize: 12, fontFamily: "Inter_400Regular" },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  errorBannerText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  primaryBtn: {
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  textBtn: { alignItems: "center", paddingVertical: 8 },
  textBtnText: { fontSize: 14, fontFamily: "Inter_500Medium" },
});
