import { validEvidenceDate } from './evidence-dates.js';

const DAY_MS = 86400000;
const INTERVALS = [1, 3, 7];

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validDate(value) {
  try {
    validEvidenceDate(value);
    return true;
  } catch {
    return false;
  }
}

export function normaliseReviewSchedule(input) {
  if (!isObject(input)) throw new Error('Review schedule must be an object.');
  const output = {};
  for (const [questionId, value] of Object.entries(input)) {
    if (!questionId.startsWith('ST-') || !isObject(value)) throw new Error(`Invalid review schedule entry: ${questionId}`);
    for (const key of Object.keys(value)) {
      if (!['intervalDays', 'repetitions', 'dueAt', 'lastReviewed'].includes(key)) throw new Error(`Unsafe review schedule field: ${key}`);
    }
    if (![0, 1, 3, 7].includes(value.intervalDays)) throw new Error(`Invalid review interval for ${questionId}`);
    if (!Number.isInteger(value.repetitions) || value.repetitions < 0) throw new Error(`Invalid repetitions for ${questionId}`);
    if (!validDate(value.dueAt) || !validDate(value.lastReviewed)) throw new Error(`Invalid review date for ${questionId}`);
    const expectedInterval = value.repetitions === 0 ? 0 : value.repetitions === 1 ? 1 : value.repetitions === 2 ? 3 : 7;
    if (value.intervalDays !== expectedInterval) {
      throw new Error(`Review interval for ${questionId} is inconsistent with its repetition count.`);
    }
    const expectedDue = Date.parse(value.lastReviewed) + value.intervalDays * DAY_MS;
    if (Date.parse(value.dueAt) !== expectedDue) {
      throw new Error(`Review due date for ${questionId} is inconsistent with its lastReviewed date and interval.`);
    }
    output[questionId] = {
      intervalDays: value.intervalDays,
      repetitions: value.repetitions,
      dueAt: value.dueAt,
      lastReviewed: value.lastReviewed,
    };
  }
  return output;
}

export function reviewScheduled(schedule, questionId, correct, now = new Date()) {
  if (typeof questionId !== 'string' || !questionId.startsWith('ST-')) throw new Error('A valid question ID is required.');
  const timestamp = now instanceof Date ? now : new Date(now);
  if (!Number.isFinite(timestamp.getTime())) throw new Error('Invalid review timestamp.');
  const current = normaliseReviewSchedule(schedule);
  const previous = current[questionId] ?? { intervalDays: 0, repetitions: 0 };
  const repetitions = correct ? previous.repetitions + 1 : 0;
  const intervalDays = correct ? INTERVALS[Math.min(repetitions - 1, INTERVALS.length - 1)] : 0;
  return {
    ...current,
    [questionId]: {
      intervalDays,
      repetitions,
      dueAt: new Date(timestamp.getTime() + intervalDays * DAY_MS).toISOString(),
      lastReviewed: timestamp.toISOString(),
    },
  };
}

export function dueReviews(schedule, now = new Date()) {
  const timestamp = now instanceof Date ? now : new Date(now);
  if (!Number.isFinite(timestamp.getTime())) throw new Error('Invalid review timestamp.');
  return Object.entries(normaliseReviewSchedule(schedule))
    .filter(([, value]) => Date.parse(value.dueAt) <= timestamp.getTime())
    .sort(([leftId, left], [rightId, right]) => Date.parse(left.dueAt) - Date.parse(right.dueAt) || leftId.localeCompare(rightId))
    .map(([questionId]) => questionId);
}

export function getReviewIds(progress, now = new Date()) {
  return [...new Set([...(progress.reviewQueue ?? []), ...dueReviews(progress.reviewSchedule ?? {}, now)])];
}
