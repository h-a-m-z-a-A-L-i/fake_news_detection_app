import { useAuth } from "@clerk/expo";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { clearHistoryQueries } from "@/lib/api-client-react";

export function useClearHistoryOnUserChange() {
  const { userId, isLoaded } = useAuth();
  const queryClient = useQueryClient();
  const previousUserId = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (!isLoaded) return;

    const prev = previousUserId.current;
    if (prev !== undefined && prev !== userId) {
      clearHistoryQueries(queryClient);
    }
    previousUserId.current = userId ?? null;
  }, [userId, isLoaded, queryClient]);
}
