/**
 * Firestore does not allow `undefined` values anywhere inside an object.
 * If we send `topic: undefined` (or any nested undefined), Firestore will throw:
 * "Unsupported field value: undefined".
 */
export function sanitizeForFirestore<T>(value: T): T {
  return stripUndefinedDeep(value) as T;
}

function stripUndefinedDeep(value: unknown): unknown {
  if (value === undefined) return undefined;
  if (value === null) return null;

  if (Array.isArray(value)) {
    // Keep array order; drop undefined entries.
    return value.map(stripUndefinedDeep).filter((v) => v !== undefined);
  }

  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const cleaned = stripUndefinedDeep(v);
      if (cleaned !== undefined) out[k] = cleaned;
    }
    return out;
  }

  return value;
}

