export function getSupabaseEnvironmentKey(jsonName: string, legacyName: string) {
  const legacy = Deno.env.get(legacyName);
  if (legacy) return legacy;

  const encoded = Deno.env.get(jsonName);
  if (!encoded) return null;

  try {
    const parsed = JSON.parse(encoded) as { default?: unknown };
    return typeof parsed.default === "string" ? parsed.default : null;
  } catch {
    return null;
  }
}
