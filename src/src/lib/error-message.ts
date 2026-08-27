export function errorMessage(error: unknown): string {
  if (error && typeof error === "object") {
    const e = error as { message?: string; details?: string; hint?: string; code?: string };
    const parts = [e.message, e.details, e.hint].filter(Boolean);
    if (parts.length) return `${e.code ? `[${e.code}] ` : ""}${parts.join(" — ")}`;
  }
  return String(error);
}
