import type { Href, Router } from "expo-router";

export const APP_HOME = "/(tabs)" as Href;
export const SIGN_IN_ROUTE = "/(auth)/sign-in" as Href;
export const FORGOT_PASSWORD_ROUTE = "/(auth)/forgot-password" as Href;

type AuthFinalize = {
  createdSessionId?: string | null;
  finalize: () => Promise<{ error: { message?: string } | null }>;
};

type ClerkSetActive = {
  setActive?: (params: {
    session: string;
    redirectUrl?: string;
  }) => Promise<void>;
};

export function clerkErrorMessage(
  error: { message?: string } | null | undefined,
  fallback: string,
): string {
  return error?.message?.trim() || fallback;
}

/** Clears the in-memory Clerk sign-in attempt (password vs reset flows share one object). */
export async function resetSignInAttempt(signIn: {
  reset: () => Promise<{ error: { message?: string } | null }>;
}): Promise<void> {
  await signIn.reset();
}

/** Activate session after sign-in, sign-up, or successful password reset. */
export async function completeAuthSession(
  authObject: AuthFinalize,
  clerk: ClerkSetActive,
  router: Router,
): Promise<string | null> {
  const goHome = () => router.replace(APP_HOME);

  const { error } = await authObject.finalize();
  if (!error) {
    goHome();
    return null;
  }

  const sessionId = authObject.createdSessionId;
  if (sessionId && clerk.setActive) {
    try {
      await clerk.setActive({ session: sessionId, redirectUrl: APP_HOME as string });
      goHome();
      return null;
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      return msg || clerkErrorMessage(error, "Could not complete sign in.");
    }
  }

  return clerkErrorMessage(error, "Could not complete sign in.");
}

export function getClerkPublishableKey(): string | undefined {
  const key = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim();
  return key || undefined;
}
