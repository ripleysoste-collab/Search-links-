import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface FileBranchDefinition {
  id: string;
  filename: string;
  description: string;
  contentType: string;
}

export interface FileBranchItem {
  id: string;
  filename: string;
  description: string;
  contentType: string;
  sizeBytes: number;
  updatedAt: string;
  sha256: string;
}

export const FILE_BRANCH_REGISTRY: readonly FileBranchDefinition[] = [
  {
    id: 'botvex-compress-lambda',
    filename: 'botvex-compress-lambda.zip',
    description: 'AWS Lambda Web Function · Node.js x86_64 · WebP + R2',
    contentType: 'application/zip',
  },
];

export const DEFAULT_FILE_BRANCH_DIR = path.resolve(
  process.cwd(),
  'server-files',
);

const shaCache = new Map<string, { fingerprint: string; sha256: string }>();

export function formatFileSizeBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function resolveSafeFileBranchEntry(
  rawId: unknown,
  baseDir: string = DEFAULT_FILE_BRANCH_DIR,
): { entry: FileBranchDefinition; resolvedPath: string } | null {
  if (typeof rawId !== 'string') return null;
  const cleanId = rawId.trim();
  if (!cleanId || cleanId.includes('\0') || cleanId.includes('/') || cleanId.includes('\\')) {
    return null;
  }

  const entry = FILE_BRANCH_REGISTRY.find((item) => item.id === cleanId);
  if (!entry) return null;

  const resolvedBase = path.resolve(baseDir);
  const resolvedPath = path.resolve(resolvedBase, entry.filename);
  const basePrefix = resolvedBase.endsWith(path.sep)
    ? resolvedBase
    : `${resolvedBase}${path.sep}`;
  if (!resolvedPath.startsWith(basePrefix)) {
    return null;
  }

  return { entry, resolvedPath };
}

function computeFileSha256(filePath: string, stat: fs.Stats): string {
  const fingerprint = `${stat.size}:${stat.mtimeMs}`;
  const cached = shaCache.get(filePath);
  if (cached && cached.fingerprint === fingerprint) {
    return cached.sha256;
  }

  const hash = crypto.createHash('sha256');
  const content = fs.readFileSync(filePath);
  hash.update(content);
  const digest = hash.digest('hex');
  shaCache.set(filePath, { fingerprint, sha256: digest });
  return digest;
}

export function listFileBranchItems(
  baseDir: string = DEFAULT_FILE_BRANCH_DIR,
): FileBranchItem[] {
  const items: FileBranchItem[] = [];
  for (const def of FILE_BRANCH_REGISTRY) {
    const resolved = resolveSafeFileBranchEntry(def.id, baseDir);
    if (!resolved) continue;
    try {
      const stat = fs.statSync(resolved.resolvedPath);
      if (!stat.isFile()) continue;
      items.push({
        id: def.id,
        filename: def.filename,
        description: def.description,
        contentType: def.contentType,
        sizeBytes: stat.size,
        updatedAt: stat.mtime.toISOString(),
        sha256: computeFileSha256(resolved.resolvedPath, stat),
      });
    } catch {
      // Skip files that are not present on disk
    }
  }
  return items;
}
