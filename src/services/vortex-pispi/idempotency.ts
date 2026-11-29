const seen = new Map<string, { result: unknown; at: number }>();
const TTL_MS = 24 * 60 * 60 * 1000;

export function makeIdempotencyKey(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export async function withIdempotency<T>(
  key: string,
  execute: () => Promise<T>,
): Promise<T> {
  const existing = seen.get(key);
  if (existing && Date.now() - existing.at < TTL_MS) {
    return existing.result as T;
  }
  const result = await execute();
  seen.set(key, { result, at: Date.now() });
  return result;
}

export function clearIdempotencyCache(): void {
  seen.clear();
}
