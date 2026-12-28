import { flattenLessons } from './course.js';
import { capstoneResultPasses } from './capstone-shared.js';
import { createProgress, latestCompletionTimestamp, normaliseProgress, validEvidenceDate } from './progress.js';

export { normaliseReviewSchedule, reviewScheduled, dueReviews, getReviewIds } from './review.js';

export function certificateEligible(progress, course) {
  const lessons = flattenLessons(course);
  if (lessons.length !== 30) return false;
  const completed = new Set(progress.completedLessons ?? []);
  if (completed.has('ST-PHD-30')) return false;
  const taughtLessons = lessons.filter((lesson) => lesson.id !== 'ST-PHD-30');
  if (lessons.some((lesson) => lesson.id === 'ST-PHD-30')) {
    if (!taughtLessons.every((lesson) => completed.has(lesson.id))) return false;
    if (!capstoneResultPasses(progress.capstoneResult, course.capstone, progress.selectedCase)) return false;
  } else if (!lessons.every((lesson) => completed.has(lesson.id))) {
    return false;
  }
  const nanoProjects = Array.isArray(course.nanoProjects) ? course.nanoProjects : null;
  const anchors = ['ST-101-06', 'ST-201-12', 'ST-301-18', 'ST-401-24', 'ST-PHD-28'];
  const expectsNanoProjects = anchors.every((id) => lessons.some((lesson) => lesson.id === id));
  if (expectsNanoProjects) {
    if (!nanoProjects || ['101', '201', '301', '401', 'PhD'].some((id) => !nanoProjects.some((spec) => spec.id === id))) return false;
  }
  if (nanoProjects && nanoProjects.some((spec) => !progress.nanoProjects?.[spec.id])) return false;
  try {
    normaliseProgress({ ...createProgress(), ...progress }, lessons, { requirePassingAttempts: true, capstone: course.capstone, nanoProjects });
    return true;
  } catch {
    return false;
  }
}

export function createCertificateModel(course, progress, { learnerName = '', issuedAt = new Date().toISOString() } = {}) {
  if (!certificateEligible(progress, course)) throw new Error('Certificate requires all lessons to be complete and valid.');
  const name = learnerName.trim() || 'Independent learner';
  if (name.length > 80) throw new Error('Learner name must be 80 characters or fewer.');
  validEvidenceDate(issuedAt, 'Certificate issue date');
  const lessons = flattenLessons(course);
  const taughtLessons = lessons.filter((lesson) => lesson.id !== 'ST-PHD-30');
  const latestCompletion = latestCompletionTimestamp(progress, taughtLessons);
  if (latestCompletion !== null && Date.parse(issuedAt) < latestCompletion) {
    throw new Error('Certificate issue date chronology cannot predate course completion evidence.');
  }
  const hasCapstone = lessons.some((lesson) => lesson.id === 'ST-PHD-30');
  return {
    title: hasCapstone ? 'Certificate of Coursework Completion' : 'Certificate of Completion',
    courseTitle: course.course.title,
    learnerName: name,
    issuedAt,
    lessonsCompleted: hasCapstone ? taughtLessons.length : lessons.length,
    totalLessons: hasCapstone ? taughtLessons.length : lessons.length,
    capstoneSubmission: hasCapstone ? 'local-evidence-recorded-independent-review-not-verified' : null,
    statement: hasCapstone
      ? `${name} completed all ${taughtLessons.length} taught lessons and recorded local capstone submission evidence in ${course.course.title}. Independent capstone assessment remains external and is not verified by this record.`
      : `${name} completed all ${lessons.length} lessons in ${course.course.title}.`,
  };
}

export function renderCertificate(container, model) {
  container.replaceChildren();
  const article = document.createElement('article');
  article.className = 'certificate-sheet';
  const title = document.createElement('h1');
  title.id = 'certificate-title';
  title.textContent = model.title;
  const course = document.createElement('p');
  course.className = 'eyebrow';
  course.textContent = model.courseTitle;
  const name = document.createElement('h2');
  name.textContent = model.learnerName;
  const statement = document.createElement('p');
  statement.textContent = model.statement;
  const meta = document.createElement('dl');
  for (const [label, value] of [['Issued', model.issuedAt], [model.capstoneSubmission ? 'Taught lessons' : 'Lessons', `${model.lessonsCompleted} / ${model.totalLessons}`]]) {
    const term = document.createElement('dt');
    term.textContent = label;
    const description = document.createElement('dd');
    description.textContent = value;
    meta.append(term, description);
  }
  const note = document.createElement('p');
  note.className = 'helper-text';
  note.textContent = 'Local coursework record · capstone evidence is unverified · no account or central registry · independent capstone assessment is external and not claimed';
  article.append(title, course, name, statement, meta, note);
  container.append(article);
}
