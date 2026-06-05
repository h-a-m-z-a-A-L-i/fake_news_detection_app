import { useAuth } from "@clerk/expo";
import { Redirect } from "expo-router";
import React from "react";

import { APP_HOME, SIGN_IN_ROUTE } from "@/lib/auth-routing";

export default function Index() {
  const { isSignedIn, isLoaded } = useAuth();

  if (!isLoaded) return null;

  if (isSignedIn) {
    return <Redirect href={APP_HOME} />;
  }

  return <Redirect href={SIGN_IN_ROUTE} />;
}
