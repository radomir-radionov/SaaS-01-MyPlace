export const PASSWORD_MIN_LENGTH = 8;

const UPPERCASE = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const LOWERCASE = "abcdefghjkmnpqrstuvwxyz";
const DIGITS = "23456789";
const SPECIAL = "!@#$%^&*-_+=";
const ALL_CHARS = UPPERCASE + LOWERCASE + DIGITS + SPECIAL;

const DEFAULT_GENERATED_LENGTH = 16;

function randomIndex(max: number): number {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  return bytes[0]! % max;
}

function pickChar(pool: string): string {
  return pool[randomIndex(pool.length)]!;
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

/** Generates a password that satisfies all suggestion rules. */
export function generateSecurePassword(
  length: number = DEFAULT_GENERATED_LENGTH,
): string {
  const size = Math.max(length, PASSWORD_MIN_LENGTH);
  const chars: string[] = [
    pickChar(UPPERCASE),
    pickChar(LOWERCASE),
    pickChar(DIGITS),
    pickChar(SPECIAL),
  ];

  while (chars.length < size) {
    chars.push(pickChar(ALL_CHARS));
  }

  return shuffle(chars).join("");
}
