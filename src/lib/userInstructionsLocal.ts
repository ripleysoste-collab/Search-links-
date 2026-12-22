import {
  USER_INSTRUCTIONS_MAX_COUNT,
  USER_INSTRUCTIONS_MIN_CHARS,
  USER_INSTRUCTIONS_STORAGE_PREFIX,
  type UserInstructionRecord,
} from '../../lib/userInstructionsShared';
import { supabase } from './supabaseClient';

export function getLocalUserInstructionsKey(userId: string): string {
  return `${USER_INSTRUCTIONS_STORAGE_PREFIX}${userId}`;
}

export function readLocalUserInstructions(userId: string): UserInstructionRecord[] {
  if (typeof window === 'undefined' || !userId) return [];
  try {
    const raw = window.localStorage.getItem(getLocalUserInstructionsKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is UserInstructionRecord =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.text === 'string' &&
          item.text.trim().length >= USER_INSTRUCTIONS_MIN_CHARS,
      )
      .slice(0, USER_INSTRUCTIONS_MAX_COUNT);
  } catch {
    return [];
  }
}

export function writeLocalUserInstructions(
  userId: string,
  items: UserInstructionRecord[],
): void {
  if (typeof window === 'undefined' || !userId) return;
  try {
    window.localStorage.setItem(
      getLocalUserInstructionsKey(userId),
      JSON.stringify(items.slice(0, USER_INSTRUCTIONS_MAX_COUNT)),
    );
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export async function readCurrentLocalUserInstructionTexts(): Promise<string[]> {
  if (typeof window === 'undefined' || !supabase) return [];
  try {
    const { data } = await supabase.auth.getSession();
    const userId = data.session?.user?.id;
    if (!userId) return [];
    return readLocalUserInstructions(userId)
      .map((item) => item.text.trim())
      .filter((text) => text.length >= USER_INSTRUCTIONS_MIN_CHARS)
      .slice(0, USER_INSTRUCTIONS_MAX_COUNT);
  } catch {
    return [];
  }
}
