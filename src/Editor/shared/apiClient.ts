export interface ApiClientConfig {
  restUrl: string;
  nonce: string;
}

export class RagnamokApiClient {
  private readonly restUrl: string;
  private readonly nonce: string;

  constructor(config: ApiClientConfig) {
    this.restUrl = config.restUrl.replace(/\/+$/, '');
    this.nonce = config.nonce;
  }

  async get<T>(path: string): Promise<T> {
    return this.request<T>('GET', path);
  }

  async getBlob(path: string): Promise<Blob> {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const response = await fetch(`${this.restUrl}${normalizedPath}`, {
      method: 'GET',
      headers: {
        'X-WP-Nonce': this.nonce,
      },
      credentials: 'same-origin',
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} on GET ${normalizedPath}`);
    }

    return response.blob();
  }

  async post<T>(path: string, body: unknown): Promise<T> {
    return this.request<T>('POST', path, body);
  }

  async delete<T>(path: string): Promise<T> {
    return this.request<T>('DELETE', path);
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const response = await fetch(`${this.restUrl}${normalizedPath}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-WP-Nonce': this.nonce,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} on ${method} ${normalizedPath}`);
    }

    return (await response.json()) as T;
  }
}
