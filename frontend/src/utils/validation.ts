export const NICKNAME_MIN_LENGTH = 2;
export const NICKNAME_MAX_LENGTH = 30;

export interface NicknameValidationResult {
  valid: boolean;
  normalized: string;
  error: string | null;
}

/**
 * Collapses repeated spaces and trims leading/trailing whitespace.
 */
export function normalizeNickname(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

/**
 * Pure validation helper for player registration nicknames.
 * Enforces 2–30 trimmed characters and rejects empty or unsafe inputs.
 */
export function validateNickname(raw: string): NicknameValidationResult {
  const normalized = normalizeNickname(raw);

  if (normalized.length === 0) {
    return {
      valid: false,
      normalized,
      error: 'Please enter a student nickname (cannot be empty or spaces only).',
    };
  }

  if (normalized.length < NICKNAME_MIN_LENGTH) {
    return {
      valid: false,
      normalized,
      error: `Nickname must be at least ${NICKNAME_MIN_LENGTH} characters long.`,
    };
  }

  if (normalized.length > NICKNAME_MAX_LENGTH) {
    return {
      valid: false,
      normalized,
      error: `Nickname must be ${NICKNAME_MAX_LENGTH} characters or fewer.`,
    };
  }

  if (/[\u0000-\u001F\u007F<>]/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Nickname contains unsupported characters.',
    };
  }

  return {
    valid: true,
    normalized,
    error: null,
  };
}
