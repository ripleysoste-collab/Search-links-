export class ResourceBusyError extends Error {
  readonly status: number;
  readonly retryAfterSeconds: number;

  constructor(message: string, status = 503, retryAfterSeconds = 5) {
    super(message);
    this.name = 'ResourceBusyError';
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function parseIntEnv(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number,
): number {
  const cleaned = (raw || '').trim().replace(/^["']|["']$/g, '').trim();
  if (!cleaned) return fallback;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(parsed)));
}

interface LimiterQueueEntry<T> {
  ownerKey?: string;
  task: () => Promise<T>;
  resolve: (value: T | PromiseLike<T>) => void;
  reject: (reason?: unknown) => void;
}

class BoundedConcurrencyPool {
  private readonly name: string;
  private readonly busyMessage: string;
  private readonly perOwnerMessage: string;
  private readonly getMaxConcurrent: () => number;
  private readonly getMaxQueue: () => number;
  private readonly getMaxPerOwner: (() => number) | null;

  private activeCount = 0;
  private readonly activeByOwner = new Map<string, number>();
  private readonly queue: Array<LimiterQueueEntry<unknown>> = [];

  constructor(options: {
    name: string;
    busyMessage: string;
    perOwnerMessage?: string;
    getMaxConcurrent: () => number;
    getMaxQueue: () => number;
    getMaxPerOwner?: () => number;
  }) {
    this.name = options.name;
    this.busyMessage = options.busyMessage;
    this.perOwnerMessage =
      options.perOwnerMessage ||
      'Tienes demasiadas solicitudes simultáneas. Espera un momento.';
    this.getMaxConcurrent = options.getMaxConcurrent;
    this.getMaxQueue = options.getMaxQueue;
    this.getMaxPerOwner = options.getMaxPerOwner ?? null;
  }

  private pump(): void {
    const maxConcurrent = this.getMaxConcurrent();
    while (this.activeCount < maxConcurrent && this.queue.length > 0) {
      const next = this.queue.shift();
      if (!next) break;
      this.startEntry(next);
    }
  }

  private startEntry<T>(entry: LimiterQueueEntry<T>): void {
    this.activeCount += 1;
    Promise.resolve()
      .then(() => entry.task())
      .then(entry.resolve, entry.reject)
      .finally(() => {
        this.activeCount = Math.max(0, this.activeCount - 1);
        if (entry.ownerKey) {
          const prev = this.activeByOwner.get(entry.ownerKey) ?? 0;
          if (prev <= 1) {
            this.activeByOwner.delete(entry.ownerKey);
          } else {
            this.activeByOwner.set(entry.ownerKey, prev - 1);
          }
        }
        this.pump();
      });
  }

  run<T>(task: () => Promise<T>, ownerKey?: string): Promise<T> {
    const cleanOwner = ownerKey?.trim() || undefined;

    if (cleanOwner && this.getMaxPerOwner) {
      const ownerActive = this.activeByOwner.get(cleanOwner) ?? 0;
      if (ownerActive >= this.getMaxPerOwner()) {
        return Promise.reject(
          new ResourceBusyError(this.perOwnerMessage, 429, 4),
        );
      }
    }

    const maxConcurrent = this.getMaxConcurrent();
    const maxQueue = this.getMaxQueue();

    if (this.activeCount >= maxConcurrent && this.queue.length >= maxQueue) {
      return Promise.reject(new ResourceBusyError(this.busyMessage, 503, 5));
    }

    if (cleanOwner) {
      this.activeByOwner.set(
        cleanOwner,
        (this.activeByOwner.get(cleanOwner) ?? 0) + 1,
      );
    }

    return new Promise<T>((resolve, reject) => {
      const entry: LimiterQueueEntry<T> = {
        ownerKey: cleanOwner,
        task,
        resolve,
        reject,
      };
      if (this.activeCount < maxConcurrent) {
        this.startEntry(entry);
      } else {
        this.queue.push(entry as LimiterQueueEntry<unknown>);
      }
    });
  }

  getStats() {
    return {
      name: this.name,
      active: this.activeCount,
      queued: this.queue.length,
      maxConcurrent: this.getMaxConcurrent(),
      maxQueue: this.getMaxQueue(),
    };
  }
}

export function getExtractMaxConcurrent(): number {
  return parseIntEnv(process.env.EXTRACT_MAX_CONCURRENT, 4, 1, 24);
}

export function getExtractMaxQueue(): number {
  return parseIntEnv(process.env.EXTRACT_MAX_QUEUE, 12, 1, 100);
}

export function getExtractMaxPerOwner(): number {
  return parseIntEnv(process.env.EXTRACT_MAX_PER_USER, 2, 1, 10);
}

export function getImageProxyMaxConcurrent(): number {
  return parseIntEnv(process.env.IMAGE_PROXY_MAX_CONCURRENT, 16, 2, 64);
}

export function getImageProxyMaxQueue(): number {
  return parseIntEnv(process.env.IMAGE_PROXY_MAX_QUEUE, 48, 4, 200);
}

export function getImageProxyMaxPerOwner(): number {
  return parseIntEnv(process.env.IMAGE_PROXY_MAX_PER_IP, 8, 2, 24);
}

const extractPool = new BoundedConcurrencyPool({
  name: 'extract',
  busyMessage:
    'El servidor está analizando varias tiendas en este momento. Reintenta en unos segundos.',
  perOwnerMessage:
    'Ya estás analizando otras páginas en este momento. Espera unos segundos a que terminen.',
  getMaxConcurrent: getExtractMaxConcurrent,
  getMaxQueue: getExtractMaxQueue,
  getMaxPerOwner: getExtractMaxPerOwner,
});

const imageProxyPool = new BoundedConcurrencyPool({
  name: 'image-proxy',
  busyMessage:
    'Demasiadas descargas de imágenes simultáneas. Reintenta en unos segundos.',
  perOwnerMessage:
    'Demasiadas descargas de imágenes desde tu conexión. Espera un momento.',
  getMaxConcurrent: getImageProxyMaxConcurrent,
  getMaxQueue: getImageProxyMaxQueue,
  getMaxPerOwner: getImageProxyMaxPerOwner,
});

export function runWithExtractSlot<T>(
  task: () => Promise<T>,
  ownerKey?: string,
): Promise<T> {
  return extractPool.run(task, ownerKey);
}

export function runWithImageProxySlot<T>(
  task: () => Promise<T>,
  ownerKey?: string,
): Promise<T> {
  return imageProxyPool.run(task, ownerKey);
}

export function getResourceLimiterStats() {
  return {
    extract: extractPool.getStats(),
    imageProxy: imageProxyPool.getStats(),
  };
}
