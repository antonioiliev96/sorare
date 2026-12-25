import "server-only";

const ENDPOINT = "https://api.sorare.com/graphql";
const REQUEST_TIMEOUT_MS = 10_000;
/** Wait for a 429 only when Sorare asks for a short pause. */
const MAX_RETRY_WAIT_S = 10;

const apiKey = process.env.SORARE_API_KEY;

export const hasApiKey = Boolean(apiKey);

/**
 * Sorare limits each query by "complexity" (500 without a key, 30000 with a
 * key). Each list item costs about the same, so the page sizes are set to stay
 * below the limit. Measured costs: game index ~16 per game, game details ~107.
 * The key sizes keep a margin for the outer query cost.
 */
export const PAGE_SIZE = {
  gameIndex: hasApiKey ? 1500 : 30,
  gameDetails: hasApiKey ? 250 : 4,
} as const;

export class SorareError extends Error {
  constructor(
    message: string,
    readonly code: string | null = null,
    readonly status: number | null = null,
  ) {
    super(message);
  }

  get isRateLimit() {
    return this.status === 429;
  }
}

export async function sorareQuery<T>(
  query: string,
  variables: Record<string, unknown> = {},
  retried = false,
): Promise<T> {
  const headers: Record<string, string> = {
    "content-type": "application/json",
    accept: "application/json",
  };
  if (apiKey) headers.APIKEY = apiKey;

  let res: Response;
  try {
    res = await fetch(ENDPOINT, {
      method: "POST",
      headers,
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    throw new SorareError(
      `Sorare API did not answer: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  if (res.status === 429) {
    const wait = Number(res.headers.get("retry-after"));
    if (!retried && Number.isFinite(wait) && wait <= MAX_RETRY_WAIT_S) {
      await new Promise((resolve) => setTimeout(resolve, Math.max(wait, 1) * 1000));
      return sorareQuery<T>(query, variables, true);
    }
    throw new SorareError("Sorare API rate limit reached", "RATE_LIMITED", 429);
  }

  const body = (await res.json().catch(() => null)) as {
    data?: T;
    errors?: { message: string; extensions?: { code?: string } }[];
  } | null;

  if (body?.errors?.length) {
    throw new SorareError(
      body.errors.map((e) => e.message).join("; "),
      body.errors[0].extensions?.code ?? null,
      res.status,
    );
  }
  if (!res.ok || !body?.data) {
    throw new SorareError(`Sorare API returned HTTP ${res.status}`, null, res.status);
  }
  return body.data;
}
