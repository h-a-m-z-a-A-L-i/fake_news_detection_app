import { checkApiHealth, getApiBaseUrl } from "@/lib/api-client-react";
import { useCallback, useEffect, useState } from "react";

const FALLBACK_CHECK_URL = "https://www.google.com/generate_204";

async function probeNetwork(): Promise<boolean> {
  if (getApiBaseUrl()) {
    const apiOk = await checkApiHealth();
    if (apiOk) return true;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    await fetch(FALLBACK_CHECK_URL, { method: "HEAD", signal: controller.signal });
    clearTimeout(timeout);
    return true;
  } catch {
    return false;
  }
}

export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(true);

  const recheck = useCallback(async () => {
    setIsOnline(await probeNetwork());
  }, []);

  useEffect(() => {
    void recheck();
    const interval = setInterval(() => {
      void recheck();
    }, 30000);
    return () => clearInterval(interval);
  }, [recheck]);

  return { isOnline, recheck };
}
