/**
 * Raised when the persisted database schema does not yet allow the requested
 * avatar identifier (for example before migration 004 has been applied).
 *
 * The player service catches this and retries with a schema-safe fallback
 * avatar so registration does not fail with a 500.
 */
export class AvatarNotSupportedError extends Error {
  public readonly avatarId: string;
  public readonly databaseError?: unknown;

  constructor(avatarId: string, databaseError?: unknown) {
    super(`Avatar "${avatarId}" is not supported by the current database schema`);
    this.name = 'AvatarNotSupportedError';
    this.avatarId = avatarId;
    this.databaseError = databaseError;
  }
}
