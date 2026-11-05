/** A non-2xx response. `message` is the server's `{ error }` text when it sent one. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST';
  /** Objects are sent as JSON; strings are sent as-is with `contentType`. */
  body?: unknown;
  contentType?: string;
  facilitatorKey?: string;
}

/** Thin fetch wrapper: JSON in and out, typed ApiError on failure. */
export class ApiClient {
  constructor(private readonly baseUrl = '') {}

  get<T>(path: string, opts: Omit<RequestOptions, 'method' | 'body'> = {}): Promise<T> {
    return this.request<T>(path, { ...opts, method: 'GET' });
  }

  post<T>(path: string, body?: unknown, opts: Omit<RequestOptions, 'method' | 'body'> = {}): Promise<T> {
    return this.request<T>(path, { ...opts, method: 'POST', body });
  }

  /** GET a file (e.g. CSV) as a Blob, with the same auth and error handling as `request`. */
  async download(path: string, { facilitatorKey }: Pick<RequestOptions, 'facilitatorKey'> = {}): Promise<Blob> {
    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}${path}`, { headers: facilitatorKey ? { 'x-facilitator-key': facilitatorKey } : {} });
    } catch {
      throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
    }
    if (!res.ok) {
      const data = (await ApiClient.parseJson(res).catch(() => null)) as { error?: string } | null;
      throw new ApiError(res.status, data?.error ?? `Request failed (${res.status})`);
    }
    return res.blob();
  }

  async request<T>(path: string, { method = 'GET', body, contentType, facilitatorKey }: RequestOptions = {}): Promise<T> {
    const headers: Record<string, string> = { accept: 'application/json' };
    if (facilitatorKey) headers['x-facilitator-key'] = facilitatorKey;
    let payload: BodyInit | undefined;
    if (typeof body === 'string') {
      payload = body;
      headers['content-type'] = contentType ?? 'text/plain';
    } else if (body !== undefined) {
      payload = JSON.stringify(body);
      headers['content-type'] = 'application/json';
    }

    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}${path}`, { method, headers, body: payload });
    } catch {
      throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
    }

    const data = await ApiClient.parseJson(res);
    if (!res.ok) {
      const message = (data as { error?: string } | null)?.error ?? `Request failed (${res.status})`;
      throw new ApiError(res.status, message);
    }
    return data as T;
  }

  private static async parseJson(res: Response): Promise<unknown> {
    const text = await res.text();
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch {
      if (res.ok) throw new ApiError(res.status, 'The server sent an unexpected response');
      return null; // non-2xx with a non-JSON body (e.g. proxy error page): the status message is enough
    }
  }
}
