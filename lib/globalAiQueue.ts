export type GlobalAiTaskPriority = 'express' | 'normal';

interface QueuedAiTask<T = unknown> {
  userId: string;
  priority: GlobalAiTaskPriority;
  enqueuedAt: number;
  fn: () => Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
}

const DEFAULT_GLOBAL_AI_CONCURRENCY = 4;
const DEFAULT_GLOBAL_MAX_ACTIVE_JOBS = 6;
const DEFAULT_QUEUE_MAX_JOBS_PER_USER = 2;
const DEFAULT_QUEUE_USER_QUANTUM = 4;
const MAX_CONSECUTIVE_EXPRESS_BEFORE_YIELD = 6;
const ADAPTIVE_COOLDOWN_STEP_MS = [2_500, 4_500, 7_500];

function parsePositiveIntEnv(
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

export function getGlobalAiConcurrency(): number {
  return parsePositiveIntEnv(
    process.env.GLOBAL_AI_CONCURRENCY,
    DEFAULT_GLOBAL_AI_CONCURRENCY,
    1,
    16,
  );
}

export function getGlobalMaxActiveJobs(): number {
  return parsePositiveIntEnv(
    process.env.GLOBAL_MAX_ACTIVE_JOBS,
    DEFAULT_GLOBAL_MAX_ACTIVE_JOBS,
    1,
    50,
  );
}

export function getMaxConcurrentJobsPerUser(isAdmin = false): number {
  const base = parsePositiveIntEnv(
    process.env.QUEUE_MAX_CONCURRENT_JOBS_PER_USER,
    DEFAULT_QUEUE_MAX_JOBS_PER_USER,
    1,
    10,
  );
  return isAdmin ? Math.max(base, 6) : base;
}

export function getQueueUserQuantum(): number {
  return parsePositiveIntEnv(
    process.env.QUEUE_USER_QUANTUM,
    DEFAULT_QUEUE_USER_QUANTUM,
    1,
    12,
  );
}

const expressQueue: QueuedAiTask[] = [];
const normalQueuesByUser = new Map<string, QueuedAiTask[]>();
const activeUserRing: string[] = [];

let ringCursor = 0;
let currentUserStreak = 0;
let consecutiveExpressRuns = 0;
let activeSlots = 0;
let globalCooldownUntil = 0;
let consecutiveTransientErrors = 0;
let cooldownWakeTimer: ReturnType<typeof setTimeout> | null = null;
let pumpScheduled = false;

function totalNormalQueued(): number {
  let total = 0;
  for (const list of normalQueuesByUser.values()) {
    total += list.length;
  }
  return total;
}

function scheduleCooldownWake(delayMs: number): void {
  if (cooldownWakeTimer) {
    clearTimeout(cooldownWakeTimer);
    cooldownWakeTimer = null;
  }
  const safeDelay = Math.max(100, delayMs);
  cooldownWakeTimer = setTimeout(() => {
    cooldownWakeTimer = null;
    pumpGlobalAiQueue();
  }, safeDelay);
}

function triggerAdaptiveGlobalCooldown(): void {
  consecutiveTransientErrors += 1;
  const stepIdx = Math.min(
    consecutiveTransientErrors - 1,
    ADAPTIVE_COOLDOWN_STEP_MS.length - 1,
  );
  const pauseMs = ADAPTIVE_COOLDOWN_STEP_MS[stepIdx];
  const targetUntil = Date.now() + pauseMs;
  if (targetUntil > globalCooldownUntil) {
    globalCooldownUntil = targetUntil;
  }
}

function recordGlobalAiSuccess(): void {
  consecutiveTransientErrors = 0;
}

function isTransientAiFailure(err: unknown): boolean {
  if (err && typeof err === 'object') {
    const kind = (err as { kind?: unknown }).kind;
    if (kind === 'transient') return true;
  }
  const msg = err instanceof Error ? err.message.toUpperCase() : '';
  return (
    msg.includes('503') ||
    msg.includes('429') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVERLOADED')
  );
}

function dequeueNextFairTask(): QueuedAiTask | null {
  const hasExpress = expressQueue.length > 0;
  const hasNormal = activeUserRing.length > 0;

  if (!hasExpress && !hasNormal) return null;

  // Express lane for single-product edits unless it exceeded anti-starvation yield cap
  if (
    hasExpress &&
    (!hasNormal || consecutiveExpressRuns < MAX_CONSECUTIVE_EXPRESS_BEFORE_YIELD)
  ) {
    consecutiveExpressRuns += 1;
    return expressQueue.shift() ?? null;
  }

  // Fair Round-Robin across active users (quantum = QUEUE_USER_QUANTUM turns per user)
  const quantum = getQueueUserQuantum();
  let safetyIterations = activeUserRing.length;

  while (activeUserRing.length > 0 && safetyIterations > 0) {
    safetyIterations -= 1;
    if (ringCursor >= activeUserRing.length) {
      ringCursor = 0;
      currentUserStreak = 0;
    }

    const userId = activeUserRing[ringCursor];
    const userQueue = normalQueuesByUser.get(userId);
    if (!userQueue || userQueue.length === 0) {
      normalQueuesByUser.delete(userId);
      activeUserRing.splice(ringCursor, 1);
      currentUserStreak = 0;
      if (ringCursor >= activeUserRing.length) ringCursor = 0;
      continue;
    }

    const nextTask = userQueue.shift()!;
    consecutiveExpressRuns = 0;
    currentUserStreak += 1;

    if (userQueue.length === 0) {
      normalQueuesByUser.delete(userId);
      activeUserRing.splice(ringCursor, 1);
      currentUserStreak = 0;
      if (ringCursor >= activeUserRing.length) ringCursor = 0;
    } else if (currentUserStreak >= quantum && activeUserRing.length > 1) {
      ringCursor = (ringCursor + 1) % activeUserRing.length;
      currentUserStreak = 0;
    }

    return nextTask;
  }

  if (hasExpress) {
    consecutiveExpressRuns += 1;
    return expressQueue.shift() ?? null;
  }

  return null;
}

function pumpGlobalAiQueue(): void {
  pumpScheduled = false;
  const maxConcurrency = getGlobalAiConcurrency();

  while (activeSlots < maxConcurrency) {
    const now = Date.now();
    if (now < globalCooldownUntil) {
      scheduleCooldownWake(globalCooldownUntil - now);
      return;
    }

    const task = dequeueNextFairTask();
    if (!task) return;

    activeSlots += 1;
    void (async () => {
      try {
        const result = await task.fn();
        recordGlobalAiSuccess();
        task.resolve(result);
      } catch (err) {
        if (isTransientAiFailure(err)) {
          triggerAdaptiveGlobalCooldown();
        }
        task.reject(err);
      } finally {
        activeSlots = Math.max(0, activeSlots - 1);
        schedulePumpGlobalAiQueue();
      }
    })();
  }
}

function schedulePumpGlobalAiQueue(): void {
  if (pumpScheduled) return;
  pumpScheduled = true;
  queueMicrotask(pumpGlobalAiQueue);
}

export function scheduleGlobalAiTask<T>(
  options: {
    userId?: string;
    priority?: GlobalAiTaskPriority;
  },
  fn: () => Promise<T>,
): Promise<T> {
  const userId = (options.userId || '').trim() || '__anonymous__';
  const priority: GlobalAiTaskPriority = options.priority ?? 'normal';

  return new Promise<T>((resolve, reject) => {
    const task: QueuedAiTask<T> = {
      userId,
      priority,
      enqueuedAt: Date.now(),
      fn,
      resolve,
      reject,
    };

    if (priority === 'express') {
      expressQueue.push(task as QueuedAiTask);
    } else {
      let userQueue = normalQueuesByUser.get(userId);
      if (!userQueue) {
        userQueue = [];
        normalQueuesByUser.set(userId, userQueue);
        activeUserRing.push(userId);
      }
      userQueue.push(task as QueuedAiTask);
    }

    schedulePumpGlobalAiQueue();
  });
}

export function getGlobalAiQueueStats(): {
  concurrency: number;
  activeSlots: number;
  expressQueued: number;
  normalQueued: number;
  activeUsersInRing: number;
  cooldownActiveMs: number;
} {
  return {
    concurrency: getGlobalAiConcurrency(),
    activeSlots,
    expressQueued: expressQueue.length,
    normalQueued: totalNormalQueued(),
    activeUsersInRing: activeUserRing.length,
    cooldownActiveMs: Math.max(0, globalCooldownUntil - Date.now()),
  };
}
