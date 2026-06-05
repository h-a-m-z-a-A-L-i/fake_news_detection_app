import { Feather } from "@expo/vector-icons";
import { useAuth, useClerk, useSignIn } from "@clerk/expo";
import * as Haptics from "expo-haptics";
import { Link, useRouter } from "expo-router";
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
import {
  APP_HOME,
  clerkErrorMessage,
  completeAuthSession,
  FORGOT_PASSWORD_ROUTE,
  resetSignInAttempt,
} from "@/lib/auth-routing";

type Phase = "credentials" | "device-trust";

export default function SignInScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const clerk = useClerk();
  const { isSignedIn } = useAuth();
  const { signIn, errors, fetchStatus } = useSignIn();
  const formErrors = errors as unknown as {
    global?: { message?: string };
    fields?: Record<string, { message?: string }>;
  };

  const [phase, setPhase] = useState<Phase>("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [verifyCode, setVerifyCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const isLoading = fetchStatus === "fetching";

  useEffect(() => {
    if (isSignedIn) {
      router.replace(APP_HOME);
    }
  }, [isSignedIn, router]);

  const handleSignIn = async () => {
    if (!email.trim() || !password) return;
    setLocalError(null);
    setVerifyCode("");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    await resetSignInAttempt(signIn);

    const { error } = await signIn.password({
      identifier: email.trim(),
      password,
    });
    if (error) {
      setLocalError(clerkErrorMessage(error, "Sign in failed. Check your email and password."));
      return;
    }

    if (signIn.status === "needs_client_trust") {
      setPhase("device-trust");
      const { error: sendError } = await signIn.mfa.sendEmailCode();
      if (sendError) {
        setLocalError(clerkErrorMessage(sendError, "Could not send verification code."));
      }
      return;
    }

    if (signIn.status === "needs_second_factor") {
      setLocalError(
        "This account uses two-factor authentication. Sign in on the web, or disable 2FA in your Clerk settings for testing.",
      );
      return;
    }

    if (signIn.status === "needs_new_password") {
      setLocalError("Finish resetting your password on the Forgot password screen.");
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
        `Could not sign in (status: ${signIn.status ?? "unknown"}). Try again.`,
      ),
    );
  };

  const handleVerifyDevice = async () => {
    if (!verifyCode.trim()) return;
    setLocalError(null);

    const { error } = await signIn.mfa.verifyEmailCode({ code: verifyCode.trim() });
    if (error) {
      setLocalError(clerkErrorMessage(error, "Invalid verification code."));
      return;
    }

    if (signIn.status === "complete" || signIn.createdSessionId) {
      const finalizeError = await completeAuthSession(signIn, clerk, router);
      if (finalizeError) {
        setLocalError(finalizeError);
      }
      return;
    }

    setLocalError(`Verification incomplete (status: ${signIn.status ?? "unknown"}).`);
  };

  const handleBackToCredentials = async () => {
    setPhase("credentials");
    setVerifyCode("");
    setLocalError(null);
    await resetSignInAttempt(signIn);
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  if (phase === "device-trust") {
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
            <Feather name="smartphone" size={28} color={colors.primary} />
          </View>
          <Text style={[styles.title, { color: colors.foreground }]}>Verify this device</Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            Enter the 6-digit code sent to{"\n"}
            {email}
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <TextInput
            style={[
              styles.input,
              { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border },
            ]}
            placeholder="6-digit code"
            placeholderTextColor={colors.mutedForeground}
            value={verifyCode}
            onChangeText={setVerifyCode}
            keyboardType="numeric"
            maxLength={6}
            textAlign="center"
          />
          {formErrors.fields?.code ? (
            <Text style={styles.errorText}>{formErrors.fields.code.message}</Text>
          ) : null}
        </View>

        {localError ? <ErrorBanner message={localError} /> : null}

        <Pressable
          style={({ pressed }) => [
            styles.primaryBtn,
            {
              backgroundColor: colors.primary,
              opacity: pressed || !verifyCode.trim() || isLoading ? 0.6 : 1,
            },
          ]}
          onPress={handleVerifyDevice}
          disabled={!verifyCode.trim() || isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.primaryBtnText}>Continue</Text>
          )}
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.textBtn, { opacity: pressed ? 0.5 : 1 }]}
          onPress={() => void signIn.mfa.sendEmailCode()}
          disabled={isLoading}
        >
          <Text style={[styles.textBtnText, { color: colors.primary }]}>Resend code</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.textBtn, { opacity: pressed ? 0.5 : 1 }]}
          onPress={() => void handleBackToCredentials()}
        >
          <Text style={[styles.textBtnText, { color: colors.mutedForeground }]}>Back</Text>
        </Pressable>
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
      <View style={styles.header}>
        <View style={[styles.iconCircle, { backgroundColor: colors.primary + "22" }]}>
          <Feather name="shield" size={28} color={colors.primary} />
        </View>
        <Text style={[styles.title, { color: colors.foreground }]}>Welcome back</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          Sign in with your email and password
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>EMAIL</Text>
          <TextInput
            style={[
              styles.input,
              { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border },
            ]}
            placeholder="you@example.com"
            placeholderTextColor={colors.mutedForeground}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {formErrors.fields?.emailAddress ? (
            <Text style={styles.errorText}>{formErrors.fields.emailAddress.message}</Text>
          ) : null}
          {formErrors.fields?.identifier ? (
            <Text style={styles.errorText}>{formErrors.fields.identifier.message}</Text>
          ) : null}
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>PASSWORD</Text>
          <View style={styles.passwordRow}>
            <TextInput
              style={[
                styles.input,
                styles.passwordInput,
                { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border },
              ]}
              placeholder="Your password"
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
          {formErrors.fields?.password ? (
            <Text style={styles.errorText}>{formErrors.fields.password.message}</Text>
          ) : null}
          <Link href={FORGOT_PASSWORD_ROUTE} asChild>
            <Pressable
              style={styles.forgotBtn}
              onPress={() => void resetSignInAttempt(signIn)}
            >
              <Text style={[styles.forgotText, { color: colors.primary }]}>Forgot password?</Text>
            </Pressable>
          </Link>
        </View>
      </View>

      {(localError || formErrors.global) && (
        <ErrorBanner message={localError ?? formErrors.global?.message ?? ""} />
      )}

      <Pressable
        style={({ pressed }) => [
          styles.primaryBtn,
          {
            backgroundColor: colors.primary,
            opacity: pressed || !email.trim() || !password || isLoading ? 0.6 : 1,
          },
        ]}
        onPress={handleSignIn}
        disabled={!email.trim() || !password || isLoading}
      >
        {isLoading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.primaryBtnText}>Sign in</Text>
        )}
      </Pressable>

      <View style={styles.switchRow}>
        <Text style={[styles.switchText, { color: colors.mutedForeground }]}>
          Don&apos;t have an account?{" "}
        </Text>
        <Link href="/(auth)/sign-up" asChild>
          <Pressable onPress={() => void resetSignInAttempt(signIn)}>
            <Text style={[styles.switchLink, { color: colors.primary }]}>Sign up</Text>
          </Pressable>
        </Link>
      </View>
    </ScrollView>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <View style={[styles.errorBanner, { backgroundColor: "#fee2e2", borderColor: "#fca5a5" }]}>
      <Feather name="alert-circle" size={15} color="#dc2626" />
      <Text style={[styles.errorBannerText, { color: "#dc2626" }]}>{message}</Text>
    </View>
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
  forgotBtn: {
    alignSelf: "flex-end",
    paddingTop: 4,
  },
  forgotText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
});
