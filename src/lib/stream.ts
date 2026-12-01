/** Reveals text word by word. Demo mode uses it so the UI behaves like a streamed model reply (honestly labelled "simulated stream"). */
export async function* fakeStream(text: string, signal?: AbortSignal, delay = 14): AsyncGenerator<string> {
  const parts = text.match(/\S+\s*|\s+/g) ?? [];
  for (const p of parts) {
    if (signal?.aborted) return;
    yield p;
    await new Promise((r) => setTimeout(r, delay));
  }
}
