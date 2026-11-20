/** Bound actual bytes before parsing; Content-Length is only an early check. */
export class BodyTooLarge extends Error {}

export async function readBoundedBody(req: Request, maxBytes: number): Promise<Uint8Array<ArrayBuffer>> {
  const length = Number(req.headers.get("content-length"));
  if (Number.isFinite(length) && length > maxBytes) {
    await req.body?.cancel().catch(() => undefined);
    throw new BodyTooLarge();
  }
  const reader = req.body?.getReader();
  if (!reader) return new Uint8Array(0);
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw new BodyTooLarge();
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const result = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result;
}

export async function readJsonInput(req: Request, maxBytes = 96 * 1024): Promise<{ data: unknown; tooLarge: boolean }> {
  try {
    return { data: JSON.parse(new TextDecoder().decode(await readBoundedBody(req, maxBytes))), tooLarge: false };
  } catch (error) {
    return { data: null, tooLarge: error instanceof BodyTooLarge };
  }
}
