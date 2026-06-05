export type AnalysisVerdict = "credible" | "suspicious" | "fake";

export type AnalysisReason = {
  type: "bad" | "good" | "neutral";
  icon: string;
  text: string;
};

/** Gemini free-tier quota returned on POST /api/analyze */
export type RateStatus = {
  used: number;
  remaining: number;
  resetInSeconds: number;
};

export type HistoryItem = {
  id: number;
  score: number;
  verdict: AnalysisVerdict;
  reasons: string[] | AnalysisReason[];
  explanation?: string | null;
  inputText?: string | null;
  inputUrl?: string | null;
  createdAt?: string;
};

export type AnalysisResult = {
  id?: number;
  score: number;
  verdict: AnalysisVerdict;
  reasons: string[] | AnalysisReason[];
  explanation?: string | null;
  inputText?: string | null;
  inputUrl?: string | null;
  createdAt?: string;
  rateStatus?: RateStatus | null;
};

const BAD_REASON_PREFIXES = ["🚩", "🚫", "❌", "⚠️", "⚠"];
const GOOD_REASON_PREFIXES = ["✅", "✓"];
const NEUTRAL_REASON_PREFIXES = ["ℹ️", "ℹ", "🔍", "📰", "❓"];

function inferReasonType(text: string): AnalysisReason["type"] {
  const t = text.trim();
  if (BAD_REASON_PREFIXES.some((p) => t.startsWith(p))) return "bad";
  if (GOOD_REASON_PREFIXES.some((p) => t.startsWith(p))) return "good";
  if (NEUTRAL_REASON_PREFIXES.some((p) => t.startsWith(p))) return "neutral";
  return "neutral";
}

export function formatReasonText(reason: string | AnalysisReason): string {
  if (typeof reason === "string") return reason;
  return reason.text ?? "";
}

export function normalizeReason(
  reason: string | AnalysisReason,
): AnalysisReason & { body: string } {
  if (typeof reason === "string") {
    const body = reason.trim();
    return {
      type: inferReasonType(body),
      icon: "",
      text: body,
      body,
    };
  }

  const body = (reason.text ?? "").trim();
  return {
    type: reason.type ?? inferReasonType(body),
    icon: reason.icon ?? "",
    text: body,
    body,
  };
}

export function normalizeReasons(
  reasons: string[] | AnalysisReason[] | undefined | null,
): Array<AnalysisReason & { body: string }> {
  if (!reasons?.length) return [];
  return reasons.map(normalizeReason).filter((r) => r.body.length > 0);
}

export function verdictLabel(verdict: AnalysisVerdict): string {
  const labels: Record<AnalysisVerdict, string> = {
    credible: "Credible",
    suspicious: "Suspicious",
    fake: "Likely Fake",
  };
  return labels[verdict];
}

export function verdictColor(verdict: AnalysisVerdict): string {
  const colors: Record<AnalysisVerdict, string> = {
    credible: "#16a34a",
    suspicious: "#d97706",
    fake: "#dc2626",
  };
  return colors[verdict];
}

export function isRateLimitExhausted(rate: RateStatus | null | undefined): boolean {
  return rate != null && rate.remaining <= 0;
}

export function isRateLimitLow(rate: RateStatus | null | undefined): boolean {
  return rate != null && rate.remaining > 0 && rate.remaining <= 3;
}

export function formatRateLimitMessage(rate: RateStatus): string {
  if (rate.remaining <= 0) {
    const mins = Math.max(1, Math.ceil(rate.resetInSeconds / 60));
    return `Analysis limit reached (${rate.used} used). Try again in about ${mins} min.`;
  }
  if (rate.remaining <= 3) {
    return `${rate.remaining} of ${rate.used + rate.remaining} analyses left this minute (resets in ${rate.resetInSeconds}s).`;
  }
  return `${rate.remaining} analyses available this minute.`;
}
