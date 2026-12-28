export function flattenLessons(course) {
  return course.levels.flatMap((level) => level.lessons.map((lesson) => ({
    ...lesson,
    levelId: level.id,
    levelName: level.name,
    levelPassingScore: level.passingScore,
  })));
}

export function getLesson(lessons, id) {
  return lessons.find((lesson) => lesson.id === id) ?? null;
}

export function searchLessons(lessons, query) {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [...lessons];
  return lessons.filter((lesson) => {
    const haystack = [
      lesson.id,
      lesson.title,
      lesson.subtitle,
      ...(lesson.concepts ?? []),
      ...(lesson.content ?? []).flatMap((section) => [section.heading, section.body]),
    ].join(' ').toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}

export function formatMinutes(minutes) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder === 0 ? `${hours} hr` : `${hours} hr ${remainder} min`;
}

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

const ALLOWED_TAGS = new Set([
  'p', 'strong', 'em', 'ul', 'ol', 'li', 'h3', 'h4', 'code', 'pre',
  'blockquote', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'a', 'br', 'hr',
]);
const DROP_BLOCKS = /<(script|style|iframe|object|embed|form|input|button|meta|link|base)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
const DROP_TAGS = /<(script|style|iframe|object|embed|form|input|button|meta|link|base)\b[^>]*\/?\s*>/gi;

// Conservative allowlist renderer: text is escaped, attributes are discarded,
// and links are emitted only when the entire attribute list is one safe href.
export function sanitizeHtml(value) {
  if (typeof value !== 'string') return '';
  const input = value
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(DROP_BLOCKS, '')
    .replace(DROP_TAGS, '');
  const tagPattern = /<\/?([a-zA-Z][a-zA-Z0-9]*)([^>]*)>/g;
  let output = '';
  let cursor = 0;
  for (const match of input.matchAll(tagPattern)) {
    const raw = match[0];
    const tag = match[1].toLowerCase();
    const closing = raw.startsWith('</');
    output += escapeHtml(input.slice(cursor, match.index));
    if (!ALLOWED_TAGS.has(tag)) {
      // Drop unknown tags and their attributes; retain only the text between them.
    } else if (tag === 'a' && !closing) {
      const href = match[2].match(/^\s*href\s*=\s*(["'])(https:\/\/[^\s"']+|mailto:[^\s"']+)\1\s*$/i);
      output += href
        ? `<a href="${escapeHtml(href[2])}" rel="noopener noreferrer nofollow">`
        : '<a>';
    } else if (tag === 'br' || tag === 'hr') {
      output += `<${tag}>`;
    } else {
      output += `<${closing ? '/' : ''}${tag}>`;
    }
    cursor = match.index + raw.length;
  }
  output += escapeHtml(input.slice(cursor));
  return output;
}
