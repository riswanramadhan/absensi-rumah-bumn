/**
 * Capitalize the first letter of each word in a string.
 * e.g. "john doe" → "John Doe"
 */
export function capitalizeWords(text: string): string {
  if (!text) return '';
  return text
    .split(' ')
    .map(word => {
      if (!word) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

/**
 * Capitalize only the first letter of the text.
 * e.g. "hello world" → "Hello world"
 */
export function capitalizeFirstLetter(text: string): string {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Fields that should be auto-capitalized (word-level).
 */
export const CAPITALIZE_WORD_FIELDS = [
  'full_name',
  'university',
  'major',
  'birth_place',
] as const;

/**
 * Fields that should be capitalized at sentence level.
 */
export const CAPITALIZE_SENTENCE_FIELDS = [
  'address',
] as const;

/**
 * Fields that should remain lowercase.
 */
export const NO_CAPITALIZE_FIELDS = [
  'username',
  'email',
  'password',
  'instagram_username',
] as const;

/**
 * Auto-capitalize a value based on the field name.
 * Returns the appropriately capitalized value.
 */
export function autoCapitalize(fieldName: string, value: string): string {
  if ((NO_CAPITALIZE_FIELDS as readonly string[]).includes(fieldName)) {
    return value;
  }
  if ((CAPITALIZE_WORD_FIELDS as readonly string[]).includes(fieldName)) {
    return capitalizeWords(value);
  }
  if ((CAPITALIZE_SENTENCE_FIELDS as readonly string[]).includes(fieldName)) {
    return capitalizeFirstLetter(value);
  }
  // Default: capitalize words for any name-like field
  return value;
}
