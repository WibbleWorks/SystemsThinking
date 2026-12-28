const PLACEHOLDER_WORDS = new Set([
  'test', 'tests', 'data', 'fixture', 'sample', 'dummy', 'placeholder', 'lorem', 'ipsum',
  'todo', 'tbd', 'tbc', 'na', 'none', 'asdf', 'qwerty', 'xxx', 'xxxx', 'foo',
  'bar', 'temp', 'temporary', 'unknown', 'empty', 'blank', 'invalid',
]);

function wordsOf(value) {
  return value.toLowerCase().match(/[a-z0-9]+/g) ?? [];
}

export function validMeaningfulText(value, label, { minimum = 20, maximum = 20000 } = {}) {
  if (typeof value !== 'string' || value.length > maximum || value.trim().length < minimum) {
    throw new Error(`${label} must contain meaningful text between ${minimum} and ${maximum} characters.`);
  }
  const trimmed = value.trim();
  const compact = trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '');
  if (compact.length < minimum || new Set(compact).size < 4) {
    throw new Error(`${label} must contain meaningful artifact detail, not a repeated character or trivial placeholder.`);
  }
  const words = wordsOf(trimmed);
  const substantive = words.filter((word) => word.length > 1 && !PLACEHOLDER_WORDS.has(word));
  if (new Set(substantive).size < 2) {
    throw new Error(`${label} must contain meaningful artifact detail, not placeholder or test text.`);
  }
  if (words.length >= 4 && new Set(words).size <= 2) {
    throw new Error(`${label} must contain meaningful artifact detail, not repeated placeholder words.`);
  }
  return value;
}
