export type GlobalAiTaskPriority = 'express' | 'normal';
export type PrimaryVisionAgentId =
  | 'openrouter_1'
  | 'openrouter_2'
  | 'openrouter_3';
export type StandbyVisionAgentId = 'gemini' | 'cloudflare';
export type VisionAgentId = PrimaryVisionAgentId | StandbyVisionAgentId;

export const PRIMARY_VISION_AGENT_IDS: readonly PrimaryVisionAgentId[] = [
  'openrouter_1',
  'openrouter_2',
  'openrouter_3',
];

export const STANDBY_VISION_AGENT_IDS: readonly StandbyVisionAgentId[] = [
  'gemini',
  'cloudflare',
];

export const ALL_VISION_AGENT_IDS: readonly VisionAgentId[] = [
  ...PRIMARY_VISION_AGENT_IDS,
  ...STANDBY_VISION_AGENT_IDS,
];

interface QueuedAiTask<T = unknown> {
  userId: string;
  priority: GlobalAiTaskPriority;
  enqueuedAt: number;
  fn: (agentId: VisionAgentId) => Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
}

interface AgentPoolState {
  id: VisionAgentId;
  activeSlots: number;
  cooldownUntil: number;
  consecutiveTransientErrors: number;
  totalCompleted: number;
  totalTransientErrors: number;
  cooldownWakeTimer: ReturnType<typeof setTimeout> | null;
}

const DEFAULT_SINGLE_AGENT_CONCURRENCY = 4;
const DEFAULT_MULTI_AGENT_PER_PROVIDER_CONCURRENCY = 3;
const DEFAULT_TWO_AGENT_MAX_ACTIVE_JOBS = 8;
const DEFAULT_THREE_AGENT_MAX_ACTIVE_JOBS = 10;
const DEFAULT_QUEUE_MAX_JOBS_PER_USER = 2;
const DEFAULT_QUEUE_USER_QUANTUM = 4;
const MAX_CONSECUTIVE_EXPRESS_BEFORE_YIELD = 6;
const ADAPTIVE_COOLDOWN_STEP_MS = [2_500, 4_500, 7_500];

function cleanEnv(raw: string | undefined): string {
  return (raw || '').trim().replace(/^["']|["']$/g, '').trim();
}

function isUsableSecret(value: string): boolean {
  return Boolean(
    value &&
      !/^(TU_|YOUR_|CHANGE_ME|REPLACE_|EXAMPLE_)/i.test(value),
  );
}

function parsePositiveIntEnv(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number,
): number {
  const cleaned = cleanEnv(raw);
  if (!cleaned) return fallback;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(parsed)));
}

export function isVisionAgentConfigured(agentId: VisionAgentId): boolean {
  if (
    agentId === 'openrouter_1' ||
    agentId === 'openrouter_2' ||
    agentId === 'openrouter_3'
  ) {
    return isUsableSecret(cleanEnv(process.env.OPENROUTER_API_KEY));
  }
  if (agentId === 'gemini') {
    return isUsableSecret(cleanEnv(process.env.GEMINI_API_KEY));
  }
  if (agentId === 'cloudflare') {
    const accountId =
      cleanEnv(process.env.CLOUDFLARE_ACCOUNT_ID) ||
      cleanEnv(process.env.R2_ACCOUNT_ID);
    const apiToken = cleanEnv(process.env.CLOUDFLARE_WORKERS_AI_API_TOKEN);
    return isUsableSecret(accountId) && isUsableSecret(apiToken);
  }
  return false;
}

export function getPrimaryConfiguredVisionAgents(): PrimaryVisionAgentId[] {
  return PRIMARY_VISION_AGENT_IDS.filter((id) => isVisionAgentConfigured(id));
}

export function getStandbyConfiguredVisionAgents(): StandbyVisionAgentId[] {
  return STANDBY_VISION_AGENT_IDS.filter((id) => isVisionAgentConfigured(id));
}

/**
 * Pure helper: orders configured vision agents so the 3 OpenRouter primaries
 * always come first and standby agents (Gemini, Cloudflare) only act as backup
 * when primaries are cooling down or unconfigured.
 */
export function buildOrderedVisionAgentList(params: {
  primaryConfigured: readonly PrimaryVisionAgentId[];
  standbyConfigured: readonly StandbyVisionAgentId[];
  isCoolingDown: (id: VisionAgentId) => boolean;
  preferredAgent?: VisionAgentId;
}): VisionAgentId[] {
  const sortByCooldown = (list: readonly VisionAgentId[]): VisionAgentId[] =>
    [...list].sort((a, b) => {
      const aCool = params.isCoolingDown(a) ? 1 : 0;
      const bCool = params.isCoolingDown(b) ? 1 : 0;
      return aCool - bCool;
    });

  const primaries = sortByCooldown(params.primaryConfigured);
  const standbys = sortByCooldown(params.standbyConfigured);
  const anyPrimaryReady = primaries.some((id) => !params.isCoolingDown(id));
  const anyStandbyReady = standbys.some((id) => !params.isCoolingDown(id));

  const all: VisionAgentId[] =
    !anyPrimaryReady && anyStandbyReady
      ? [...standbys, ...primaries]
      : [...primaries, ...standbys];

  if (!params.preferredAgent || !all.includes(params.preferredAgent)) {
    return all;
  }

  const preferredIsPrimary = PRIMARY_VISION_AGENT_IDS.includes(
    params.preferredAgent as PrimaryVisionAgentId,
  );
  if (preferredIsPrimary) {
    return [
      params.preferredAgent,
      ...primaries.filter((id) => id !== params.preferredAgent),
      ...standbys,
    ];
  }

  // Only honor a standby preference ahead of primaries if no primaries are configured
  // or every primary is currently cooling down.
  if (!anyPrimaryReady) {
    return [
      params.preferredAgent,
      ...standbys.filter((id) => id !== params.preferredAgent),
      ...primaries,
    ];
  }
  return all;
}

export function getConfiguredVisionAgents(): VisionAgentId[] {
  const primaries = getPrimaryConfiguredVisionAgents();
  if (primaries.length > 0) return primaries;
  const standbys = getStandbyConfiguredVisionAgents();
  return standbys.length > 0 ? standbys : ['openrouter_1'];
}

export function getAgentAiConcurrency(agentId: VisionAgentId): number {
  const activeAgents = getConfiguredVisionAgents();
  const multiAgent = activeAgents.length > 1;
  const explicitGlobal = cleanEnv(process.env.GLOBAL_AI_CONCURRENCY);

  if (
    agentId === 'openrouter_1' ||
    agentId === 'openrouter_2' ||
    agentId === 'openrouter_3'
  ) {
    const explicitOpenRouter = cleanEnv(process.env.OPENROUTER_VISION_CONCURRENCY);
    if (explicitOpenRouter) {
      return parsePositiveIntEnv(explicitOpenRouter, 3, 1, 16);
    }
  } else if (agentId === 'gemini') {
    const explicitGemini = cleanEnv(process.env.GEMINI_AI_CONCURRENCY);
    if (explicitGemini) {
      return parsePositiveIntEnv(explicitGemini, 3, 1, 16);
    }
  } else if (agentId === 'cloudflare') {
    const explicitCf = cleanEnv(process.env.CLOUDFLARE_VISION_CONCURRENCY);
    if (explicitCf) {
      return parsePositiveIntEnv(explicitCf, 3, 1, 16);
    }
  }

  if (explicitGlobal) {
    const totalCap = parsePositiveIntEnv(
      explicitGlobal,
      DEFAULT_SINGLE_AGENT_CONCURRENCY,
      1,
      24,
    );
    return multiAgent
      ? Math.max(1, Math.ceil(totalCap / activeAgents.length))
      : totalCap;
  }

  return multiAgent
    ? DEFAULT_MULTI_AGENT_PER_PROVIDER_CONCURRENCY
    : DEFAULT_SINGLE_AGENT_CONCURRENCY;
}

export function getGlobalAiConcurrency(): number {
  const activeAgents = getConfiguredVisionAgents();
  const sum = activeAgents.reduce(
    (acc, agentId) => acc + getAgentAiConcurrency(agentId),
    0,
  );
  return Math.max(1, Math.min(24, sum));
}

export function getGlobalMaxActiveJobs(): number {
  const activeAgents = getConfiguredVisionAgents();
  const defaultMaxJobs =
    activeAgents.length >= 3
      ? DEFAULT_THREE_AGENT_MAX_ACTIVE_JOBS
      : activeAgents.length === 2
        ? DEFAULT_TWO_AGENT_MAX_ACTIVE_JOBS
        : 6;
  return parsePositiveIntEnv(
    process.env.GLOBAL_MAX_ACTIVE_JOBS,
    defaultMaxJobs,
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

const agentPools: Record<VisionAgentId, AgentPoolState> = {
  openrouter_1: {
    id: 'openrouter_1',
    activeSlots: 0,
    cooldownUntil: 0,
    consecutiveTransientErrors: 0,
    totalCompleted: 0,
    totalTransientErrors: 0,
    cooldownWakeTimer: null,
  },
  openrouter_2: {
    id: 'openrouter_2',
    activeSlots: 0,
    cooldownUntil: 0,
    consecutiveTransientErrors: 0,
    totalCompleted: 0,
    totalTransientErrors: 0,
    cooldownWakeTimer: null,
  },
  openrouter_3: {
    id: 'openrouter_3',
    activeSlots: 0,
    cooldownUntil: 0,
    consecutiveTransientErrors: 0,
    totalCompleted: 0,
    totalTransientErrors: 0,
    cooldownWakeTimer: null,
  },
  gemini: {
    id: 'gemini',
    activeSlots: 0,
    cooldownUntil: 0,
    consecutiveTransientErrors: 0,
    totalCompleted: 0,
    totalTransientErrors: 0,
    cooldownWakeTimer: null,
  },
  cloudflare: {
    id: 'cloudflare',
    activeSlots: 0,
    cooldownUntil: 0,
    consecutiveTransientErrors: 0,
    totalCompleted: 0,
    totalTransientErrors: 0,
    cooldownWakeTimer: null,
  },
};

const expressQueue: QueuedAiTask[] = [];
const normalQueuesByUser = new Map<string, QueuedAiTask[]>();
const activeUserRing: string[] = [];

let ringCursor = 0;
let currentUserStreak = 0;
let consecutiveExpressRuns = 0;
let agentRoundRobinCursor = 0;
let pumpScheduled = false;

function totalNormalQueued(): number {
  let total = 0;
  for (const list of normalQueuesByUser.values()) {
    total += list.length;
  }
  return total;
}

function scheduleAgentCooldownWake(
  pool: AgentPoolState,
  delayMs: number,
): void {
  if (pool.cooldownWakeTimer) {
    clearTimeout(pool.cooldownWakeTimer);
    pool.cooldownWakeTimer = null;
  }
  const safeDelay = Math.max(100, delayMs);
  pool.cooldownWakeTimer = setTimeout(() => {
    pool.cooldownWakeTimer = null;
    schedulePumpGlobalAiQueue();
  }, safeDelay);
}

export function isVisionAgentCoolingDown(agentId: VisionAgentId): boolean {
  return Date.now() < agentPools[agentId].cooldownUntil;
}

export function recordVisionAgentTransientError(
  agentId: VisionAgentId,
  retryAfterMs?: number,
): void {
  const pool = agentPools[agentId];
  pool.consecutiveTransientErrors += 1;
  pool.totalTransientErrors += 1;

  const stepIdx = Math.min(
    pool.consecutiveTransientErrors - 1,
    ADAPTIVE_COOLDOWN_STEP_MS.length - 1,
  );
  const pauseMs =
    typeof retryAfterMs === 'number' && Number.isFinite(retryAfterMs) && retryAfterMs > 0
      ? Math.min(180_000, Math.max(ADAPTIVE_COOLDOWN_STEP_MS[stepIdx], retryAfterMs))
      : ADAPTIVE_COOLDOWN_STEP_MS[stepIdx];

  const targetUntil = Date.now() + pauseMs;
  if (targetUntil > pool.cooldownUntil) {
    pool.cooldownUntil = targetUntil;
  }
  scheduleAgentCooldownWake(pool, pool.cooldownUntil - Date.now());
}

export function recordVisionAgentSuccess(agentId: VisionAgentId): void {
  const pool = agentPools[agentId];
  pool.consecutiveTransientErrors = 0;
  pool.totalCompleted += 1;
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

function hasPendingTasks(): boolean {
  return expressQueue.length > 0 || activeUserRing.length > 0;
}

function pickReadyFromList(
  candidates: readonly VisionAgentId[],
  now: number,
  useRoundRobin: boolean,
): { agentId: VisionAgentId | null; soonestCooldownMs: number | null } {
  const readyCandidates: Array<{
    agentId: VisionAgentId;
    utilization: number;
    rrOffset: number;
  }> = [];

  let soonestCooldownMs: number | null = null;

  for (let i = 0; i < candidates.length; i++) {
    const idx = useRoundRobin
      ? (agentRoundRobinCursor + i) % candidates.length
      : i;
    const agentId = candidates[idx];
    const pool = agentPools[agentId];
    const limit = getAgentAiConcurrency(agentId);

    if (now < pool.cooldownUntil) {
      const waitMs = pool.cooldownUntil - now;
      if (soonestCooldownMs === null || waitMs < soonestCooldownMs) {
        soonestCooldownMs = waitMs;
      }
      continue;
    }

    if (pool.activeSlots < limit) {
      readyCandidates.push({
        agentId,
        utilization: pool.activeSlots / Math.max(1, limit),
        rrOffset: i,
      });
    }
  }

  if (readyCandidates.length === 0) {
    return { agentId: null, soonestCooldownMs };
  }

  readyCandidates.sort((a, b) => {
    const utilDiff = a.utilization - b.utilization;
    if (Math.abs(utilDiff) > 0.001) return utilDiff;
    return a.rrOffset - b.rrOffset;
  });

  const chosen = readyCandidates[0].agentId;
  if (useRoundRobin) {
    const chosenIndex = candidates.indexOf(chosen);
    agentRoundRobinCursor =
      chosenIndex >= 0 ? (chosenIndex + 1) % candidates.length : 0;
  }

  return { agentId: chosen, soonestCooldownMs: null };
}

function selectNextReadyVisionAgent(): {
  agentId: VisionAgentId | null;
  soonestCooldownMs: number | null;
} {
  const now = Date.now();
  const primaries = getPrimaryConfiguredVisionAgents();
  const standbys = getStandbyConfiguredVisionAgents();

  if (primaries.length > 0) {
    const primaryPick = pickReadyFromList(primaries, now, true);
    if (primaryPick.agentId) return primaryPick;

    // Engage standby insurgents only when EVERY primary agent is cooling down.
    const allPrimariesCooling = primaries.every(
      (id) => now < agentPools[id].cooldownUntil,
    );
    if (allPrimariesCooling && standbys.length > 0) {
      const standbyPick = pickReadyFromList(standbys, now, false);
      if (standbyPick.agentId) return standbyPick;
      const waits = [
        primaryPick.soonestCooldownMs,
        standbyPick.soonestCooldownMs,
      ].filter((w): w is number => w !== null);
      return {
        agentId: null,
        soonestCooldownMs: waits.length > 0 ? Math.min(...waits) : null,
      };
    }

    return primaryPick;
  }

  if (standbys.length > 0) {
    return pickReadyFromList(standbys, now, true);
  }

  return { agentId: null, soonestCooldownMs: null };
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

  while (hasPendingTasks()) {
    const { agentId, soonestCooldownMs } = selectNextReadyVisionAgent();
    if (!agentId) {
      if (soonestCooldownMs !== null) {
        for (const configuredId of getConfiguredVisionAgents()) {
          const pool = agentPools[configuredId];
          const remaining = pool.cooldownUntil - Date.now();
          if (remaining > 0 && !pool.cooldownWakeTimer) {
            scheduleAgentCooldownWake(pool, remaining);
          }
        }
      }
      return;
    }

    const task = dequeueNextFairTask();
    if (!task) return;

    const pool = agentPools[agentId];
    pool.activeSlots += 1;
    const taskStartedAt = Date.now();

    void (async () => {
      try {
        const result = await task.fn(agentId);
        if (pool.cooldownUntil <= taskStartedAt) {
          recordVisionAgentSuccess(agentId);
        }
        task.resolve(result);
      } catch (err) {
        if (isTransientAiFailure(err)) {
          recordVisionAgentTransientError(agentId);
        }
        task.reject(err);
      } finally {
        pool.activeSlots = Math.max(0, pool.activeSlots - 1);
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

export function scheduleVisionAgentTask<T>(
  options: {
    userId?: string;
    priority?: GlobalAiTaskPriority;
  },
  fn: (agentId: VisionAgentId) => Promise<T>,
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

export function scheduleGlobalAiTask<T>(
  options: {
    userId?: string;
    priority?: GlobalAiTaskPriority;
  },
  fn: () => Promise<T>,
): Promise<T> {
  return scheduleVisionAgentTask(options, () => fn());
}

export function getGlobalAiQueueStats(): {
  concurrency: number;
  activeSlots: number;
  expressQueued: number;
  normalQueued: number;
  activeUsersInRing: number;
  cooldownActiveMs: number;
  agents: Record<
    VisionAgentId,
    {
      configured: boolean;
      concurrency: number;
      activeSlots: number;
      cooldownActiveMs: number;
      totalCompleted: number;
      totalTransientErrors: number;
    }
  >;
} {
  const now = Date.now();
  const activeAgents = getConfiguredVisionAgents();
  let totalActiveSlots = 0;
  let minCooldownMs = Number.POSITIVE_INFINITY;

  for (const id of activeAgents) {
    const pool = agentPools[id];
    totalActiveSlots += pool.activeSlots;
    const rem = Math.max(0, pool.cooldownUntil - now);
    if (rem < minCooldownMs) {
      minCooldownMs = rem;
    }
  }

  return {
    concurrency: getGlobalAiConcurrency(),
    activeSlots: totalActiveSlots,
    expressQueued: expressQueue.length,
    normalQueued: totalNormalQueued(),
    activeUsersInRing: activeUserRing.length,
    cooldownActiveMs: Number.isFinite(minCooldownMs) ? minCooldownMs : 0,
    agents: {
      openrouter_1: {
        configured: isVisionAgentConfigured('openrouter_1'),
        concurrency: getAgentAiConcurrency('openrouter_1'),
        activeSlots: agentPools.openrouter_1.activeSlots,
        cooldownActiveMs: Math.max(0, agentPools.openrouter_1.cooldownUntil - now),
        totalCompleted: agentPools.openrouter_1.totalCompleted,
        totalTransientErrors: agentPools.openrouter_1.totalTransientErrors,
      },
      openrouter_2: {
        configured: isVisionAgentConfigured('openrouter_2'),
        concurrency: getAgentAiConcurrency('openrouter_2'),
        activeSlots: agentPools.openrouter_2.activeSlots,
        cooldownActiveMs: Math.max(0, agentPools.openrouter_2.cooldownUntil - now),
        totalCompleted: agentPools.openrouter_2.totalCompleted,
        totalTransientErrors: agentPools.openrouter_2.totalTransientErrors,
      },
      openrouter_3: {
        configured: isVisionAgentConfigured('openrouter_3'),
        concurrency: getAgentAiConcurrency('openrouter_3'),
        activeSlots: agentPools.openrouter_3.activeSlots,
        cooldownActiveMs: Math.max(0, agentPools.openrouter_3.cooldownUntil - now),
        totalCompleted: agentPools.openrouter_3.totalCompleted,
        totalTransientErrors: agentPools.openrouter_3.totalTransientErrors,
      },
      gemini: {
        configured: isVisionAgentConfigured('gemini'),
        concurrency: getAgentAiConcurrency('gemini'),
        activeSlots: agentPools.gemini.activeSlots,
        cooldownActiveMs: Math.max(0, agentPools.gemini.cooldownUntil - now),
        totalCompleted: agentPools.gemini.totalCompleted,
        totalTransientErrors: agentPools.gemini.totalTransientErrors,
      },
      cloudflare: {
        configured: isVisionAgentConfigured('cloudflare'),
        concurrency: getAgentAiConcurrency('cloudflare'),
        activeSlots: agentPools.cloudflare.activeSlots,
        cooldownActiveMs: Math.max(0, agentPools.cloudflare.cooldownUntil - now),
        totalCompleted: agentPools.cloudflare.totalCompleted,
        totalTransientErrors: agentPools.cloudflare.totalTransientErrors,
      },
    },
  };
}
