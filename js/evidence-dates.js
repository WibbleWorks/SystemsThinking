const ISO_EVIDENCE_DATE = /^(\d{4})-(\d{2})-(\d{2})(?:[Tt](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(?:[Zz]|([+-])(\d{2}):(\d{2})))?$/;

function isLeapYear(year) {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

export function parseEvidenceDate(value, label = 'Date') {
  if (typeof value !== 'string' || value.length === 0 || value.length > 40) {
    throw new Error(`${label} must be a valid ISO date or timestamp.`);
  }
  const match = ISO_EVIDENCE_DATE.exec(value);
  if (!match) throw new Error(`${label} must be a valid ISO date or timestamp.`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const days = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (month < 1 || month > 12 || day < 1 || day > days[month - 1]) {
    throw new Error(`${label} must be a real calendar date.`);
  }
  if (match[4] !== undefined) {
    const hour = Number(match[4]);
    const minute = Number(match[5]);
    const second = Number(match[6] ?? 0);
    const offsetHour = Number(match[9] ?? 0);
    const offsetMinute = Number(match[10] ?? 0);
    if (hour > 23 || minute > 59 || second > 59 || offsetHour > 23 || offsetMinute > 59) {
      throw new Error(`${label} must contain a valid time.`);
    }
  }
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) throw new Error(`${label} must be a valid ISO date or timestamp.`);
  return timestamp;
}

export function validEvidenceDate(value, label = 'Date') {
  parseEvidenceDate(value, label);
  return value;
}

export function validPastEvidenceDate(value, label = 'Date') {
  const timestamp = parseEvidenceDate(value, label);
  if (timestamp > Date.now() + 5 * 60 * 1000) {
    throw new Error(`${label} cannot be in the future.`);
  }
  return value;
}
