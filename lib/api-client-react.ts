import {
  useMutation,
  useQuery,
  type QueryClient,
  type UseMutationOptions,
  type UseMutationResult,
  type UseQueryOptions,
  type UseQueryResult,
} from "@tanstack/react-query";

import type { AnalysisResult, HistoryItem, RateStatus } from "@/lib/types";

export type AnalyzeRequest = {
  inputText: string | null;
  inputUrl: string | null;
};

export type AnalyzeResponse = AnalysisResult & {
  id: number;
  rateStatus?: RateStatus;
};

export type ListHistoryResponse = { items: HistoryItem[] };
export type DeleteHistoryRequest = { id: number };
export type DeleteHistoryResponse = { success: boolean };

let apiBaseUrl = "";
let authTokenGetter: (() => Promise<string | null> | string | null) | null = null;

function normalizeBaseUrl(url: string) {
  return url.replace(/\/+$/, "");
}

export function getApiBaseUrl(): string {
  return apiBaseUrl;
}

export function getHealthCheckUrl(): string | null {
  if (!apiBaseUrl) return null;
  return `${apiBaseUrl}/api/healthz`;
}

function createApiUrl(path: string) {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${apiBaseUrl}${cleanPath}`;
}

async function parseErrorMessage(response: Response): Promise<string> {
  const fallback = `Request failed with status ${response.status}`;
  try {
    const body = (await response.json()) as { message?: string; error?: string };
    return body.error || body.message || fallback;
  } catch {
    return fallback;
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type") && init?.body) {
    headers.set("Content-Type", "application/json");
  }

  if (authTokenGetter) {
    const token = await authTokenGetter();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(createApiUrl(path), { ...init, headers });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  if (response.status === 204) {
    return { success: true } as T;
  }

  const text = await response.text();
  if (!text) {
    return { success: true } as T;
  }

  return JSON.parse(text) as T;
}

export function setBaseUrl(url: string) {
  apiBaseUrl = normalizeBaseUrl(url);
}

export function setAuthTokenGetter(
  getter: (() => Promise<string | null> | string | null) | null,
) {
  authTokenGetter = getter;
}

export async function checkApiHealth(): Promise<boolean> {
  const url = getHealthCheckUrl();
  if (!url) return false;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);
    if (!response.ok) return false;
    const body = (await response.json()) as { status?: string };
    return body.status === "ok";
  } catch {
    return false;
  }
}

export const historyQueryRoot = ["history"] as const;

export function getListHistoryQueryKey(userId: string | null | undefined) {
  return [...historyQueryRoot, userId ?? ""] as const;
}

export function clearHistoryQueries(queryClient: QueryClient) {
  queryClient.removeQueries({ queryKey: historyQueryRoot });
}

export function useAnalyzeArticle(
  options?: {
    mutation?: UseMutationOptions<AnalyzeResponse, Error, { data: AnalyzeRequest }>;
  },
): UseMutationResult<AnalyzeResponse, Error, { data: AnalyzeRequest }> {
  return useMutation({
    mutationFn: ({ data }) =>
      apiFetch<AnalyzeResponse>("/api/analyze", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    ...options?.mutation,
  });
}

export function useListHistory(
  userId: string | null | undefined,
  options?: Omit<
    UseQueryOptions<ListHistoryResponse, Error, ListHistoryResponse>,
    "queryKey" | "queryFn" | "enabled"
  > & { enabled?: boolean },
): UseQueryResult<ListHistoryResponse, Error> {
  const { enabled: enabledOption, ...rest } = options ?? {};
  return useQuery({
    queryKey: getListHistoryQueryKey(userId),
    queryFn: () => apiFetch<ListHistoryResponse>("/api/history"),
    enabled: Boolean(userId) && (enabledOption ?? true),
    ...rest,
  });
}

export function useDeleteHistory(
  options?: {
    mutation?: UseMutationOptions<DeleteHistoryResponse, Error, DeleteHistoryRequest>;
  },
): UseMutationResult<DeleteHistoryResponse, Error, DeleteHistoryRequest> {
  return useMutation({
    mutationFn: ({ id }) =>
      apiFetch<DeleteHistoryResponse>(`/api/history/${id}`, {
        method: "DELETE",
      }),
    ...options?.mutation,
  });
}
