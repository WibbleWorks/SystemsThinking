import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { flattenLessons } from '../js/course.js';
import { certificateEligible, createCertificateModel } from '../js/study-tools.js';
import * as progressApi from '../js/progress.js';
import { evaluateCapstone } from '../js/capstone-shared.js';
import { scoreAttempt } from '../js/quiz.js';
import {
  canAccessLesson,
  createProgress,
  exportProgress,
  importProgress,
  loadProgressResult,
  recordQuizAttempt,
  STORAGE_KEY,
} from '../js/progress.js';
import { loadCourse as loadSourceCourse } from '../scripts/build-course-data.mjs';
import { loadCourse } from './server-helper.mjs';

const root = resolve(import.meta.dirname, '..');
const nanoProjects = JSON.parse(readFileSync(resolve(root, 'nano-projects.json'), 'utf8'));
const course = { ...loadCourse(root), nanoProjects };
const lessons = flattenLessons(course);
const VALID_DATE = '2026-12-27T00:00:00Z';
const REQUIREMENTS = [...progressApi.NANO_REQUIREMENTS];

function possibleFor(question) {
  return question.type === 'constructed-response'
    ? question.rubric.reduce((total, criterion) => total + criterion.points, 0)
    : 1;
}

function fractionalLesson() {
  const lesson = JSON.parse(readFileSync(resolve(root, 'tests/fixtures/valid-lesson.json'), 'utf8'));
  lesson.quiz.questions[4].rubric[0].points = 0.5;
  lesson.quiz.questions[4].rubric[1].points = 0.25;
  return lesson;
}

function validAttempt(lesson, overrides = {}) {
  const questions = lesson.quiz.questions.slice(0, lesson.quiz.sampleSize);
  const possible = questions.reduce((total, question) => total + possibleFor(question), 0);
  return {
    passed: true,
    score: 100,
    earned: possible,
    possible,
    completedAt: VALID_DATE,
    questionIds: questions.map((question) => question.id),
    conceptScores: {},
    ...overrides,
  };
}

function validProposal(overrides = {}) {
  return {
    status: 'approved',
    proposalArtifact: 'Fixture proposal artifact or reference (test data)',
    panelFeedback: 'Fixture panel feedback with architecture, risk, and economic challenges (test data)',
    revisionLog: 'Fixture revision log recording the response and decision rationale (test data)',
    reviewedAt: VALID_DATE,
    reviewer: {
      name: 'Fixture Reviewer (test data)',
      role: 'Automated fixture metadata; not independent human review',
    },
    localAttestation: true,
    attestationStatus: 'unverified-local',
    ...overrides,
  };
}

function validNanoEvidence(spec, overrides = {}) {
  return {
    completedAt: VALID_DATE,
    artifacts: Object.fromEntries(spec.requiredArtifactFields.map((field) => [field.id, `Fixture ${field.label} artifact (test data)`])),
    confirmations: Object.fromEntries(spec.checklist.map((item) => [item.id, true])),
    ...overrides,
  };
}

function validDossierArtifacts() {
  return Object.fromEntries(course.capstone.dossierRequirements.map((requirement) => [
    requirement.id,
    `Fixture ${requirement.id} dossier artifact/reference with inspectable evidence (test data)`,
  ]));
}

function validCapstoneResult(overrides = {}) {
  return {
    reviewer: 'Fixture Reviewer (unverified local metadata)',
    reviewedAt: VALID_DATE,
    total: 24,
    riskScore: 4,
    passed: true,
    localAttestation: true,
    attestationStatus: 'unverified-local',
    independentVerification: 'external-required',
    noZero: true,
    criticalIssue: false,
    scores: { C1: 4, C2: 4, C3: 4, C4: 4, C5: 4, C6: 4 },
    caseId: 'aster',
    dossierArtifacts: validDossierArtifacts(),
    defenceArtifact: 'Fixture recorded 10-minute defence artifact/reference (test data)',
    defenceDurationMinutes: 10,
    reviewerFeedback: 'Fixture reviewer feedback addressing architecture, evidence, risk, and economics (test data)',
    revisionLog: 'Fixture capstone revision log recording feedback responses and decision rationale (test data)',
    ...overrides,
  };
}

function validCapstoneOptions(overrides = {}) {
  const result = validCapstoneResult();
  return {
    reviewer: result.reviewer,
    reviewedAt: result.reviewedAt,
    criticalIssue: result.criticalIssue,
    dossierArtifacts: result.dossierArtifacts,
    defenceArtifact: result.defenceArtifact,
    defenceDurationMinutes: result.defenceDurationMinutes,
    reviewerFeedback: result.reviewerFeedback,
    revisionLog: result.revisionLog,
    localAttestation: result.localAttestation,
    attestationStatus: result.attestationStatus,
    independentVerification: result.independentVerification,
    ...overrides,
  };
}

function validProgress() {
  const progress = createProgress();
  for (const lesson of lessons.slice(0, -1)) {
    const attempt = validAttempt(lesson);
    progress.completedLessons.push(lesson.id);
    progress.quizAttempts[lesson.id] = [attempt];
    progress.completionEvidence[lesson.id] = attempt;
  }
  progress.completedLessons.push('ST-NANO');
  progress.milestoneEvidence = { completedAt: VALID_DATE, requirements: [...REQUIREMENTS] };
  progress.selectedCase = { id: 'aster', label: 'Aster Health', source: 'course-pack' };
  progress.capstoneResult = validCapstoneResult();
  progress.nanoProjects = Object.fromEntries(nanoProjects.map((spec) => [spec.id, validNanoEvidence(spec)]));
  progress.proposalReview = validProposal();
  return progress;
}

function wrapper(progress) {
  return JSON.stringify({
    format: 'systems-thinking-progress',
    version: 1,
    courseId: 'systems-thinking',
    exportedAt: VALID_DATE,
    progress,
  });
}

function importFull(progress) {
  return importProgress(wrapper(progress), lessons, course.capstone, nanoProjects);
}

function exportFull(progress) {
  return exportProgress(progress, lessons, VALID_DATE, course.capstone, nanoProjects);
}

test('strict full-course evidence has a valid control', () => {
  const progress = validProgress();
  const restored = importFull(progress);
  assert.equal(restored.completedLessons.length, 30);
  assert.equal(certificateEligible(restored, course), true);
});

test('import rejects empty question evidence even when raw totals look plausible', () => {
  const progress = validProgress();
  for (const lesson of lessons.slice(0, -1)) {
    progress.quizAttempts[lesson.id][0].questionIds = [];
    progress.completionEvidence[lesson.id].questionIds = [];
  }
  assert.throws(() => importFull(progress), /question/i);
});

test('import rejects invalid attempt dates', () => {
  const progress = validProgress();
  progress.quizAttempts[lessons[0].id][0].completedAt = 'not-a-date';
  progress.completionEvidence[lessons[0].id].completedAt = 'not-a-date';
  assert.throws(() => importFull(progress), /date/i);
});

test('import rejects raw totals inconsistent with the sampled questions', () => {
  const progress = validProgress();
  const lesson = lessons[0];
  progress.quizAttempts[lesson.id][0] = validAttempt(lesson, { earned: 1, possible: 1 });
  progress.completionEvidence[lesson.id] = validAttempt(lesson, { earned: 1, possible: 1 });
  assert.throws(() => importFull(progress), /possible|question|ratio/i);
});

test('import rejects arbitrary nano-project requirement strings', () => {
  const progress = validProgress();
  progress.milestoneEvidence.requirements = ['x', 'x', 'x', 'x'];
  assert.throws(() => importFull(progress), /milestone|requirement/i);
});

test('recording enforces prerequisites and complete attempt shapes', () => {
  const second = lessons[1];
  assert.throws(() => recordQuizAttempt(createProgress(), second.id, validAttempt(second), second), /prerequisite|locked/i);
  const first = lessons[0];
  assert.throws(() => recordQuizAttempt(createProgress(), first.id, validAttempt(first, { questionIds: [null] }), first), /question/i);
});

test('certificate eligibility uses strict evidence validation and does not claim labs', () => {
  const progress = validProgress();
  const first = lessons[0];
  progress.completionEvidence[first.id] = validAttempt(first, { score: 200, earned: 200, possible: 100, completedAt: 'bad' });
  progress.milestoneEvidence = {};
  progress.capstoneResult.reviewer = '';
  progress.capstoneResult.reviewedAt = 'bad';
  assert.equal(certificateEligible(progress, course), false);
  assert.throws(() => exportFull(progress));
  const valid = validProgress();
  assert.doesNotMatch(createCertificateModel(course, valid).statement, /labs/i);
});

test('source course loading includes five authoritative nano-project specs', () => {
  const sourceCourse = loadSourceCourse(root);
  assert.deepEqual(sourceCourse.nanoProjects.map((spec) => spec.id), ['101', '201', '301', '401', 'PhD']);
  assert.deepEqual(sourceCourse.nanoProjects.map((spec) => spec.anchorLesson), ['ST-101-06', 'ST-201-12', 'ST-301-18', 'ST-401-24', 'ST-PHD-28']);
  const phd = sourceCourse.nanoProjects.at(-1);
  for (const field of ['inquiryQuestionEvidencePlan', 'modelValidationNote', 'externalityGovernanceAnalysis', 'standardsPlatformCounterScenario']) {
    assert.ok(phd.requiredArtifactFields.some((candidate) => candidate.id === field), `Missing PhD artifact field ${field}`);
  }
  assert.equal(sourceCourse.diagnostic.ungraded, true);
  assert.equal(sourceCourse.diagnostic.locksContent, false);
  assert.deepEqual(sourceCourse.diagnostic.areas.map((area) => area.id), ['terminology', 'artifacts', 'evidenceFormat', 'reviewTopics']);
  for (const area of sourceCourse.diagnostic.areas) {
    assert.equal(area.optionSupport.length, area.options.length);
    assert.equal(new Set(area.optionSupport).size, area.options.length, `${area.id} support must differ by option`);
  }
});

test('proposal review recording validates before mutation and labels attestation unverified', () => {
  const original = validProgress();
  original.proposalReview = null;
  original.capstoneResult = null;
  const recorded = progressApi.recordProposalReview(original, validProposal({ status: 'revised' }), lessons);
  assert.equal(recorded.proposalReview.status, 'revised');
  assert.equal(recorded.proposalReview.attestationStatus, 'unverified-local');
  assert.equal(recorded.proposalReview.localAttestation, true);
  assert.equal(original.proposalReview, null, 'Recording must not mutate the input before validation');

  const invalidReviews = [
    validProposal({ status: 'independent-human-approved' }),
    validProposal({ proposalArtifact: '  ' }),
    validProposal({ panelFeedback: '' }),
    validProposal({ revisionLog: '' }),
    validProposal({ reviewedAt: 'not-a-date' }),
    validProposal({ reviewer: { name: '', role: 'Fixture role' } }),
    validProposal({ localAttestation: false }),
    validProposal({ attestationStatus: 'independent-human-proof' }),
  ];
  for (const review of invalidReviews) {
    assert.throws(() => progressApi.recordProposalReview(original, review, lessons), /proposal|reviewer|attestation|date|status/i);
  }
});

test('evidence quality rejects repeated characters, placeholder text, and forged review metadata', () => {
  const original = validProgress();
  original.proposalReview = null;
  original.capstoneResult = null;
  for (const placeholder of ['xxxxxxxxxxxxxxxxxxxx', 'test data test data test data', 'placeholder placeholder placeholder', 'asdf asdf asdf asdf asdf', 'alpha beta gamma alpha beta gamma alpha', 'evidence evidence evidence evidence evidence evidence']) {
    assert.throws(
      () => progressApi.recordProposalReview(original, validProposal({ proposalArtifact: placeholder }), lessons),
      /meaningful|placeholder|artifact/i,
    );
  }
  assert.throws(
    () => progressApi.recordProposalReview(original, validProposal(), null),
    /lesson context|authoritative/i,
    'Proposal recording must not bypass authoritative lesson access context',
  );
  const forgedCapstone = { ...course.capstone, rubric: { ...course.capstone.rubric, passRule: { ...course.capstone.rubric.passRule, minimumTotal: 0 } } };
  const scores = Object.fromEntries(course.capstone.rubric.criteria.map((criterion) => [criterion.id, 0]));
  const capstoneProgress = validProgress();
  capstoneProgress.capstoneResult = null;
  assert.throws(() => progressApi.recordCapstoneResult(capstoneProgress, forgedCapstone, scores, validCapstoneOptions()), /authoritative|pass rule/i);
  const forgedNanoSpec = { ...nanoProjects[0], requiredArtifactFields: [nanoProjects[0].requiredArtifactFields[0]], checklist: [nanoProjects[0].checklist[0]] };
  const forgedEvidence = {
    completedAt: VALID_DATE,
    artifacts: { systemProblemBrief: 'Task context contract with beneficiary, owner, and fallback behaviour' },
    confirmations: { beneficiary: true },
  };
  assert.throws(() => progressApi.recordNanoProject(validProgress(), '101', forgedEvidence, forgedNanoSpec), /authoritative|artifact|checklist/i);
});

test('Lesson 30 navigation, recording, import, export, and load require proposal evidence', () => {
  const progress = validProgress();
  delete progress.nanoProjects;
  delete progress.proposalReview;
  const lesson30 = lessons.at(-1);
  assert.equal(canAccessLesson(lesson30.id, lessons, progress.completedLessons, progress), false);
  assert.throws(() => recordQuizAttempt(progress, lesson30.id, validAttempt(lesson30), lesson30), /proposal/i);
  const scores = Object.fromEntries(course.capstone.rubric.criteria.map((criterion) => [criterion.id, 4]));
  assert.throws(() => progressApi.recordCapstoneResult(progress, course.capstone, scores, { reviewer: 'Fixture Reviewer', independentAttestation: true }), /proposal/i);
  assert.throws(() => importFull(progress), /proposal/i);
  assert.throws(() => exportFull(progress), /proposal/i);
  const storage = { getItem: () => JSON.stringify(progress), setItem: () => {} };
  const loaded = loadProgressResult(storage, lessons, course.capstone, nanoProjects);
  assert.match(loaded.error?.message ?? '', /proposal/i);
  assert.equal(certificateEligible(progress, course), false);
});

test('direct capstone recording requires Lesson 29 as well as proposal evidence', () => {
  const progress = validProgress();
  progress.completedLessons = progress.completedLessons.filter((id) => id !== 'ST-PHD-29' && id !== 'ST-PHD-30');
  progress.capstoneResult = null;
  const scores = Object.fromEntries(course.capstone.rubric.criteria.map((criterion) => [criterion.id, 4]));
  assert.throws(() => progressApi.recordCapstoneResult(progress, course.capstone, scores, { reviewer: 'Fixture Reviewer', independentAttestation: true }), /ST-PHD-29|prerequisite/i);
});

test('nano-project recording requires inspectable artifacts and confirmations', () => {
  const spec = nanoProjects[0];
  const original = validProgress();
  delete original.nanoProjects[spec.id];
  const before = original.completedLessons.length;
  const recorded = progressApi.recordNanoProject(original, spec.id, validNanoEvidence(spec), spec);
  assert.equal(recorded.nanoProjects[spec.id].artifacts.systemProblemBrief.includes('Fixture'), true);
  assert.equal(recorded.completedLessons.length, before, 'Non-PhD projects must not add lesson milestones');
  assert.equal(original.nanoProjects[spec.id], undefined, 'Recording must not mutate the input');

  const emptyArtifacts = validNanoEvidence(spec);
  emptyArtifacts.artifacts.systemProblemBrief = '  ';
  assert.throws(() => progressApi.recordNanoProject(original, spec.id, emptyArtifacts, spec), /artifact/i);
  const missingConfirmation = validNanoEvidence(spec);
  delete missingConfirmation.confirmations[spec.checklist[0].id];
  assert.throws(() => progressApi.recordNanoProject(original, spec.id, missingConfirmation, spec), /confirmation|checklist/i);
  assert.throws(() => progressApi.completeMilestone(validProgress(), 'ST-NANO'), /artifact|evidence/i);
});

test('import rejects empty or placeholder nano artifacts and inconsistent PhD milestone evidence', () => {
  const empty = validProgress();
  empty.nanoProjects['201'].artifacts.evidenceLinkedCld = '';
  assert.throws(() => importFull(empty), /artifact/i);
  const placeholder = validProgress();
  placeholder.nanoProjects['201'].artifacts.evidenceLinkedCld = 'xxxxxxxxxxxxxxxxxxxx';
  assert.throws(() => importFull(placeholder), /artifact|meaningful/i);

  const inconsistent = validProgress();
  inconsistent.milestoneEvidence.completedAt = '2026-12-26T00:00:00Z';
  assert.throws(() => importFull(inconsistent), /milestone|nano|completedAt/i);
});

test('export and import preserve every nano artifact and proposal field', () => {
  const progress = validProgress();
  const restored = importProgress(exportFull(progress), lessons, course.capstone, nanoProjects);
  assert.deepEqual(restored.nanoProjects, progress.nanoProjects);
  assert.deepEqual(restored.proposalReview, progress.proposalReview);
  assert.equal(restored.proposalReview.attestationStatus, 'unverified-local');
});

test('certificate eligibility requires proposal evidence and all five valid nano projects', () => {
  const legacy = validProgress();
  delete legacy.nanoProjects;
  delete legacy.proposalReview;
  assert.equal(certificateEligible(legacy, course), false);

  for (const spec of nanoProjects) {
    const missing = validProgress();
    delete missing.nanoProjects[spec.id];
    assert.equal(certificateEligible(missing, course), false, `Certificate must require ${spec.id}`);
  }
  const missingProposal = validProgress();
  missingProposal.proposalReview = null;
  assert.equal(certificateEligible(missingProposal, course), false);
});

test('existing completion evidence is preserved while missing legacy evidence migrates to latest passing attempt', () => {
  const lesson = { id: 'ST-101-01', number: 1, prerequisites: [], quiz: { passingScore: 60 } };
  const older = { passed: true, score: 80, completedAt: '2026-12-27T00:00:00Z' };
  const newer = { passed: true, score: 100, completedAt: '2026-12-27T00:01:00Z' };
  const progress = createProgress();
  progress.completedLessons = [lesson.id];
  progress.quizAttempts[lesson.id] = [older, newer, { passed: false, score: 0, completedAt: '2026-12-27T00:02:00Z' }];
  progress.completionEvidence[lesson.id] = older;
  const preserved = progressApi.normaliseProgress(progress, [lesson], { requirePassingAttempts: true });
  assert.equal(preserved.completionEvidence[lesson.id].completedAt, older.completedAt);
  assert.equal(preserved.completionEvidence[lesson.id].score, 80);
  delete progress.completionEvidence[lesson.id];
  const restored = progressApi.normaliseProgress(progress, [lesson], { requirePassingAttempts: true });
  assert.equal(restored.completionEvidence[lesson.id].completedAt, newer.completedAt);
  assert.equal(restored.completionEvidence[lesson.id].score, 100);
});

test('import rejects unknown review question IDs when authoritative quiz metadata exists', () => {
  const lesson = {
    id: 'ST-101-01',
    number: 1,
    prerequisites: [],
    quiz: { passingScore: 60, sampleSize: 1, questions: [{ id: 'ST-101-01-Q1', type: 'multiple-choice' }] },
  };
  const known = createProgress();
  known.reviewQueue = ['ST-101-01-Q1'];
  known.reviewSchedule['ST-101-01-Q1'] = { intervalDays: 0, repetitions: 0, dueAt: VALID_DATE, lastReviewed: VALID_DATE };
  assert.doesNotThrow(() => importProgress(wrapper(known), [lesson]));

  const unknownQueue = createProgress();
  unknownQueue.reviewQueue = ['ST-101-01-Q999'];
  assert.throws(() => importProgress(wrapper(unknownQueue), [lesson]), /review|question/i);
  const unknownSchedule = createProgress();
  unknownSchedule.reviewSchedule['ST-101-01-Q999'] = { intervalDays: 0, repetitions: 0, dueAt: VALID_DATE, lastReviewed: VALID_DATE };
  assert.throws(() => importProgress(wrapper(unknownSchedule), [lesson]), /review|question/i);
});

test('missed-question evidence is filtered through lesson access and preserved when accessible', () => {
  const questionId = 'ST-101-02-Q1';
  const schedule = { intervalDays: 0, repetitions: 0, dueAt: VALID_DATE, lastReviewed: VALID_DATE };
  const locked = createProgress();
  locked.reviewQueue = [questionId];
  locked.reviewSchedule[questionId] = schedule;
  const filtered = importProgress(wrapper(locked), lessons, course.capstone, nanoProjects);
  assert.deepEqual(filtered.reviewQueue, []);
  assert.deepEqual(filtered.reviewSchedule, {});

  const first = lessons[0];
  const accessible = recordQuizAttempt(createProgress(), first.id, validAttempt(first), first);
  accessible.reviewQueue = [questionId];
  accessible.reviewSchedule[questionId] = schedule;
  const restored = importProgress(wrapper(accessible), lessons, course.capstone, nanoProjects);
  assert.deepEqual(restored.reviewQueue, [questionId]);
  assert.deepEqual(restored.reviewSchedule[questionId], schedule);
});

test('case selection persists with guidance metadata and own-case protections remain unverified local attestations', () => {
  const original = createProgress();
  const selected = progressApi.recordCaseSelection(original, { id: 'aster', label: 'Aster Health', source: 'course-pack' }, lessons);
  assert.equal(original.selectedCase, null);
  const restored = importProgress(wrapper(selected), lessons, course.capstone, nanoProjects);
  assert.deepEqual(restored.selectedCase, { id: 'aster', label: 'Aster Health', source: 'course-pack' });
  assert.equal(canAccessLesson('ST-101-02', lessons, ['ST-101-01'], restored), true, 'Case selection and diagnostic responses never gate content');

  const own = progressApi.recordCaseSelection(createProgress(), {
    id: 'own-organisation',
    label: 'Authorised sanitised fixture case',
    source: 'own-organisation',
    authorisedSanitised: true,
    equivalentProtections: true,
    attestationStatus: 'unverified-local',
  }, lessons);
  assert.equal(own.selectedCase.attestationStatus, 'unverified-local');
  assert.throws(() => progressApi.recordCaseSelection(createProgress(), {
    id: 'own-organisation',
    label: 'Unverified case',
    source: 'own-organisation',
    authorisedSanitised: false,
    equivalentProtections: false,
    attestationStatus: 'independent-proof',
  }, lessons), /sanitised|protection|attestation/i);
});

function assertRejectedAcrossEvidenceTools(progress, pattern) {
  assert.throws(() => importFull(progress), pattern);
  assert.throws(() => exportFull(progress), pattern);
  const storage = { getItem: () => JSON.stringify(progress), setItem: () => {} };
  const loaded = loadProgressResult(storage, lessons, course.capstone, nanoProjects);
  assert.match(loaded.error?.message ?? '', pattern);
  assert.equal(certificateEligible(progress, course), false);
}

test('strict calendar validation rejects normalized impossible dates in every evidence timestamp', () => {
  for (const mutate of [
    (progress) => {
      progress.quizAttempts[lessons[0].id][0].completedAt = '2026-02-30T00:00:00Z';
      progress.completionEvidence[lessons[0].id].completedAt = '2026-02-30T00:00:00Z';
    },
    (progress) => { progress.proposalReview.reviewedAt = '2026-02-30T00:00:00Z'; },
    (progress) => { progress.nanoProjects['101'].completedAt = '2026-02-30T00:00:00Z'; },
    (progress) => { progress.capstoneResult.reviewedAt = '2026-02-30T00:00:00Z'; },
    (progress) => { progress.lastVisited = '2026-02-30T00:00:00Z'; },
  ]) {
    const progress = validProgress();
    mutate(progress);
    assertRejectedAcrossEvidenceTools(progress, /date|chronolog/i);
  }
  const invalidExport = validProgress();
  assert.throws(() => exportProgress(invalidExport, lessons, '2026-02-30T00:00:00Z', course.capstone, nanoProjects), /date/i);
  const payload = JSON.parse(wrapper(invalidExport));
  payload.exportedAt = '2026-02-30T00:00:00Z';
  assert.throws(() => importProgress(JSON.stringify(payload), lessons, course.capstone, nanoProjects), /date/i);
  const leap = lessons[0];
  assert.doesNotThrow(() => recordQuizAttempt(createProgress(), leap.id, validAttempt(leap, { completedAt: '2024-02-29T00:00:00Z' }), leap));
});

test('objective attempts cannot claim unattainable fractional points', () => {
  const progress = validProgress();
  const lesson = lessons.find((item) => item.id === 'ST-201-07');
  const attempt = validAttempt(lesson, { earned: 3.5, possible: 5, score: 70, passed: true });
  progress.quizAttempts[lesson.id] = [attempt];
  progress.completionEvidence[lesson.id] = attempt;
  assertRejectedAcrossEvidenceTools(progress, /attain|integer|objective|invalid/i);
});

test('future evidence and exports predating completion are rejected', () => {
  const future = validProgress();
  future.quizAttempts[lessons[0].id][0].completedAt = '2099-01-01T00:00:00Z';
  future.completionEvidence[lessons[0].id].completedAt = '2099-01-01T00:00:00Z';
  assertRejectedAcrossEvidenceTools(future, /future|date|chronolog/i);
  const progress = validProgress();
  assert.throws(() => exportProgress(progress, lessons, '2026-12-26T00:00:00Z', course.capstone, nanoProjects), /export|chronolog|before/i);
  const wrapperPayload = JSON.parse(wrapper(progress));
  wrapperPayload.exportedAt = '2026-12-26T00:00:00Z';
  assert.throws(() => importProgress(JSON.stringify(wrapperPayload), lessons, course.capstone, nanoProjects), /export|chronolog|before/i);
});

test('alternate date formats cannot normalize impossible calendar dates into evidence', () => {
  for (const value of ['02/30/2026', '2026/02/30', 'February 30, 2026', 'Feb 30 2026', 'Mon, 30 Feb 2026 00:00:00 GMT']) {
    const progress = validProgress();
    progress.quizAttempts[lessons[0].id][0].completedAt = value;
    progress.completionEvidence[lessons[0].id].completedAt = value;
    assertRejectedAcrossEvidenceTools(progress, /date/i);
    const capstoneProgress = validProgress();
    capstoneProgress.capstoneResult.reviewedAt = value;
    assertRejectedAcrossEvidenceTools(capstoneProgress, /date/i);
  }
});

test('lesson completion and recording cannot predate direct or transitive prerequisites', () => {
  const progress = validProgress();
  const second = lessons[1];
  progress.quizAttempts[second.id][0].completedAt = '2026-12-26T00:00:00Z';
  progress.completionEvidence[second.id].completedAt = '2026-12-26T00:00:00Z';
  assertRejectedAcrossEvidenceTools(progress, /chronolog|prerequisite|before/i);

  const first = lessons[0];
  let recorded = recordQuizAttempt(createProgress(), first.id, validAttempt(first), first);
  assert.throws(() => recordQuizAttempt(recorded, second.id, validAttempt(second, { completedAt: '2026-12-26T00:00:00Z' }), second), /chronolog|prerequisite|before/i);
  recorded = recordQuizAttempt(recorded, second.id, validAttempt(second), second);
  const third = lessons[2];
  assert.throws(() => recordQuizAttempt(recorded, third.id, validAttempt(third, { completedAt: '2026-12-26T00:00:00Z' }), third), /chronolog|prerequisite|before/i);
});

test('nano evidence cannot predate its anchor lesson across recording and persistent evidence', () => {
  const progress = validProgress();
  progress.nanoProjects['101'].completedAt = '2026-12-26T00:00:00Z';
  assertRejectedAcrossEvidenceTools(progress, /chronolog|nano|anchor|before/i);
  const spec = nanoProjects[0];
  const original = validProgress();
  delete original.nanoProjects[spec.id];
  assert.throws(() => progressApi.recordNanoProject(original, spec.id, validNanoEvidence(spec, { completedAt: '2026-12-26T00:00:00Z' }), spec), /chronolog|nano|anchor|before/i);
});

test('proposal and capstone reviews cannot predate Lesson 29 or proposal evidence', () => {
  const earlyProposal = validProgress();
  earlyProposal.proposalReview.reviewedAt = '2026-12-26T00:00:00Z';
  assertRejectedAcrossEvidenceTools(earlyProposal, /chronolog|proposal|Lesson 29|before/i);

  const earlyCapstone = validProgress();
  earlyCapstone.capstoneResult.reviewedAt = '2026-12-26T00:00:00Z';
  assertRejectedAcrossEvidenceTools(earlyCapstone, /chronolog|capstone|proposal|Lesson 29|before/i);

  const original = validProgress();
  original.proposalReview = null;
  original.capstoneResult = null;
  assert.throws(() => progressApi.recordProposalReview(original, validProposal({ reviewedAt: '2026-12-26T00:00:00Z' }), lessons), /chronolog|proposal|Lesson 29|before/i);
});

test('proposal recording requires Lesson 29 access and meaningful artifact fields', () => {
  assert.throws(() => progressApi.recordProposalReview(createProgress(), validProposal(), lessons), /Lesson 29|prerequisite|locked/i);
  const missingPrerequisites = createProgress();
  missingPrerequisites.completedLessons = ['ST-PHD-29'];
  assert.throws(() => progressApi.recordProposalReview(missingPrerequisites, validProposal(), lessons), /Lesson 29|prerequisite|locked/i);
  const original = validProgress();
  original.proposalReview = null;
  for (const key of ['proposalArtifact', 'panelFeedback', 'revisionLog']) {
    assert.throws(() => progressApi.recordProposalReview(original, validProposal({ [key]: 'x' }), lessons), /proposal|artifact|feedback|revision|meaningful/i);
  }
});

test('local capstone evidence cannot locally complete ST-PHD-30 or verify independent review', () => {
  const local = validProgress();
  local.completedLessons.push('ST-PHD-30');
  assertRejectedAcrossEvidenceTools(local, /ST-PHD-30|external|independent/i);
  const record = createCertificateModel(course, validProgress(), { learnerName: 'Fixture Learner', issuedAt: VALID_DATE });
  assert.equal(record.title, 'Certificate of Coursework Completion');
  assert.match(record.statement, /independent capstone assessment remains external/i);
  assert.equal(record.capstoneSubmission, 'local-evidence-recorded-independent-review-not-verified');
});

test('certificate issue dates cannot predate completion evidence', () => {
  const progress = validProgress();
  assert.throws(() => createCertificateModel(course, progress, { learnerName: 'Fixture Learner', issuedAt: '2026-12-26T00:00:00Z' }), /chronolog|issued|before|completion/i);
  assert.doesNotThrow(() => createCertificateModel(course, progress, { learnerName: 'Fixture Learner', issuedAt: VALID_DATE }));
});

test('capstone completion requires case, D1–D12, defence, feedback, and revision evidence', () => {
  const valid = validProgress();
  assert.equal(certificateEligible(valid, course), true);
  assert.equal(valid.capstoneResult.attestationStatus, 'unverified-local');
  assert.equal(valid.capstoneResult.independentVerification, 'external-required');
  assert.equal(Object.keys(valid.capstoneResult.dossierArtifacts).length, 12);

  const mutations = [
    (progress) => { progress.selectedCase = null; },
    (progress) => { delete progress.capstoneResult.scores; },
    (progress) => { delete progress.capstoneResult.dossierArtifacts.D1; },
    (progress) => { progress.capstoneResult.dossierArtifacts.D12 = 'x'; },
    (progress) => { progress.capstoneResult.dossierArtifacts.D1 = 'xxxxxxxxxxxxxxxxxxxx'; },
    (progress) => { progress.capstoneResult.defenceArtifact = ''; },
    (progress) => { progress.capstoneResult.defenceDurationMinutes = 9; },
    (progress) => { progress.capstoneResult.reviewerFeedback = ''; },
    (progress) => { progress.capstoneResult.reviewerFeedback = 'placeholder placeholder placeholder'; },
    (progress) => { progress.capstoneResult.revisionLog = ''; },
    (progress) => { progress.capstoneResult.revisionLog = 'test data test data test data'; },
    (progress) => { progress.capstoneResult.localAttestation = false; },
    (progress) => { progress.capstoneResult.attestationStatus = 'verified-independent'; },
    (progress) => { progress.capstoneResult.independentVerification = 'verified'; },
  ];
  for (const mutate of mutations) {
    const progress = validProgress();
    mutate(progress);
    assertRejectedAcrossEvidenceTools(progress, /capstone|case|dossier|defence|feedback|revision|attestation|verification|evidence/i);
  }

  const legacy = validProgress();
  legacy.capstoneResult = {
    reviewer: 'Legacy Reviewer', reviewedAt: VALID_DATE, total: 24, riskScore: 4, passed: true,
    independentAttestation: true, noZero: true, criticalIssue: false,
    scores: { C1: 4, C2: 4, C3: 4, C4: 4, C5: 4, C6: 4 },
  };
  assertRejectedAcrossEvidenceTools(legacy, /capstone|dossier|attestation|evidence|field/i);
});

test('capstone recording validates complete local evidence without marking independent completion', () => {
  const original = validProgress();
  original.capstoneResult = null;
  const scores = Object.fromEntries(course.capstone.rubric.criteria.map((criterion) => [criterion.id, 4]));
  const recorded = progressApi.recordCapstoneResult(original, course.capstone, scores, validCapstoneOptions());
  assert.equal(recorded.completedLessons.includes('ST-PHD-30'), false, 'Local attestation must never mark the independent capstone complete');
  assert.equal(recorded.capstoneResult.attestationStatus, 'unverified-local');
  assert.equal(recorded.capstoneResult.independentVerification, 'external-required');
  assert.equal(recorded.capstoneResult.independentAttestation, undefined);
  assert.equal(original.capstoneResult, null, 'Recording must not mutate input before validation');

  for (const key of ['dossierArtifacts', 'defenceArtifact', 'defenceDurationMinutes', 'reviewerFeedback', 'revisionLog']) {
    const options = validCapstoneOptions();
    delete options[key];
    assert.throws(() => progressApi.recordCapstoneResult(original, course.capstone, scores, options), /capstone|case|dossier|defence|feedback|revision|evidence/i);
  }
  assert.throws(() => progressApi.recordCapstoneResult(original, course.capstone, scores, validCapstoneOptions({ reviewedAt: '2026-12-26T00:00:00Z' })), /chronolog|before|proposal|Lesson 29/i);
  const noCase = validProgress();
  noCase.capstoneResult = null;
  noCase.selectedCase = null;
  assert.throws(() => progressApi.recordCapstoneResult(noCase, course.capstone, scores, validCapstoneOptions()), /case|selection/i);
});

test('criticalIssue must be a real boolean before evaluation or persistence', () => {
  const scores = Object.fromEntries(course.capstone.rubric.criteria.map((criterion) => [criterion.id, 4]));
  assert.throws(() => evaluateCapstone(course.capstone, scores, { criticalIssue: 'true' }), /criticalIssue|boolean/i);
  const original = validProgress();
  original.capstoneResult = null;
  assert.throws(() => progressApi.recordCapstoneResult(original, course.capstone, scores, validCapstoneOptions({ criticalIssue: 'true' })), /criticalIssue|boolean/i);
  const imported = validProgress();
  imported.capstoneResult.criticalIssue = 'true';
  assertRejectedAcrossEvidenceTools(imported, /criticalIssue|boolean|capstone/i);
});

test('case labels derive from authoritative IDs and contradictory imports or capstone records are rejected', () => {
  assert.throws(() => progressApi.recordCaseSelection(createProgress(), { id: 'northstar', label: 'Aster Health', source: 'course-pack' }, lessons), /case|label|mismatch/i);
  const imported = validProgress();
  imported.selectedCase = { id: 'northstar', label: 'Aster Health', source: 'course-pack' };
  imported.capstoneResult.caseId = 'northstar';
  assertRejectedAcrossEvidenceTools(imported, /case|label|mismatch/i);

  const original = validProgress();
  original.capstoneResult = null;
  original.selectedCase = { id: 'northstar', label: 'Aster Health', source: 'course-pack' };
  const scores = Object.fromEntries(course.capstone.rubric.criteria.map((criterion) => [criterion.id, 4]));
  assert.throws(() => progressApi.recordCapstoneResult(original, course.capstone, scores, validCapstoneOptions()), /case|label|mismatch/i);
});

test('invalid-storage backup failures return read-only recovery instead of throwing', () => {
  const quota = new Error('Quota exceeded');
  quota.name = 'QuotaExceededError';
  const storage = {
    getItem: () => '{not-valid-json',
    setItem: () => { throw quota; },
  };
  let loaded;
  assert.doesNotThrow(() => { loaded = loadProgressResult(storage, lessons, course.capstone, nanoProjects); });
  assert.match(loaded.error?.message ?? '', /JSON|progress/i);
  assert.equal(loaded.backupError, quota);
  assert.deepEqual(loaded.progress.completedLessons, []);
});

test('fractional formative raw and nested concept totals preserve valid ratios', () => {
  const lesson = fractionalLesson();
  const questions = lesson.quiz.questions.slice(0, lesson.quiz.sampleSize);
  const conceptScores = {};
  for (const question of questions) {
    const current = conceptScores[question.concept] ?? { earned: 0, possible: 0, percent: 0 };
    current.possible += possibleFor(question);
    conceptScores[question.concept] = current;
  }
  for (const score of Object.values(conceptScores)) {
    score.earned = score.possible;
    score.percent = 100;
  }
  const attempt = {
    passed: true,
    score: 100,
    earned: 4.75,
    possible: 4.75,
    questionIds: questions.map((question) => question.id),
    conceptScores,
    completedAt: VALID_DATE,
  };
  const recorded = recordQuizAttempt(createProgress(), lesson.id, attempt, lesson);
  assert.equal(recorded.quizAttempts[lesson.id][0].earned, 4.75);
  assert.equal(recorded.quizAttempts[lesson.id][0].possible, 4.75);
  assert.deepEqual(recorded.quizAttempts[lesson.id][0].conceptScores, conceptScores);
  assert.equal(recorded.quizAttempts[lesson.id][0].selfAssessed, true);
  assert.equal(recorded.quizAttempts[lesson.id][0].objective.earned, 4);
  assert.equal(recorded.quizAttempts[lesson.id][0].objective.possible, 4);
  assert.equal(recorded.quizAttempts[lesson.id][0].earned - recorded.quizAttempts[lesson.id][0].objective.earned, 0.75);
});

test('fractional evidence rejects invalid totals and contradictory flags for arithmetic reasons', () => {
  const lesson = fractionalLesson();
  const questionIds = lesson.quiz.questions.slice(0, lesson.quiz.sampleSize).map((question) => question.id);
  const base = { passed: true, score: 100, earned: 4.75, possible: 4.75, questionIds, completedAt: VALID_DATE };
  assert.throws(() => recordQuizAttempt(createProgress(), lesson.id, { ...base, possible: 4.5 }, lesson), /possible|total|ratio/i);
  assert.throws(() => recordQuizAttempt(createProgress(), lesson.id, { ...base, earned: 5 }, lesson), /raw|earned|possible|ratio/i);
  const invalidRubric = fractionalLesson();
  invalidRubric.quiz.questions[4].rubric[0].points = 0;
  assert.throws(() => recordQuizAttempt(createProgress(), invalidRubric.id, { ...base, questionIds: invalidRubric.quiz.questions.slice(0, invalidRubric.quiz.sampleSize).map((question) => question.id) }, invalidRubric), /rubric|points/i);
  assert.throws(
    () => recordQuizAttempt(createProgress(), lesson.id, { ...base, passed: true, score: 50, earned: 2.375 }, lesson),
    (error) => {
      assert.doesNotMatch(error.message, /integer/i);
      return /pass|ratio/i.test(error.message);
    },
  );
});

test('authoritative course attempts require raw earned and possible totals', () => {
  const lesson = lessons[0];
  const attempt = validAttempt(lesson, { earned: undefined, possible: undefined });
  assert.throws(() => recordQuizAttempt(createProgress(), lesson.id, attempt, lesson), /raw|earned|possible/i);
  const progress = validProgress();
  progress.quizAttempts[lesson.id][0] = attempt;
  progress.completionEvidence[lesson.id] = attempt;
  assertRejectedAcrossEvidenceTools(progress, /raw|earned|possible/i);
});

test('nested concept evidence reconciles to sampled questions and raw totals', () => {
  const lesson = lessons[0];
  const questions = lesson.quiz.questions.slice(0, lesson.quiz.sampleSize);
  const conceptScores = {};
  for (const question of questions) {
    const current = conceptScores[question.concept] ?? { earned: 0, possible: 0, percent: 0 };
    current.possible += possibleFor(question);
    conceptScores[question.concept] = current;
  }
  for (const score of Object.values(conceptScores)) {
    score.earned = score.possible;
    score.percent = 100;
  }
  const valid = validAttempt(lesson, { conceptScores });
  assert.doesNotThrow(() => recordQuizAttempt(createProgress(), lesson.id, valid, lesson));

  const contradictory = validAttempt(lesson, {
    conceptScores: { ...conceptScores, [questions[0].concept]: { earned: 0, possible: 1, percent: 0 } },
  });
  assert.throws(() => recordQuizAttempt(createProgress(), lesson.id, contradictory, lesson), /concept|raw|total/i);
  const wrongPossible = validAttempt(lesson, {
    conceptScores: { ...conceptScores, [questions[0].concept]: { earned: 1, possible: 99, percent: 1 } },
  });
  assert.throws(() => recordQuizAttempt(createProgress(), lesson.id, wrongPossible, lesson), /concept|raw|possible|total/i);
});

function objectiveFixture() {
  return {
    id: 'ST-101-01',
    number: 1,
    prerequisites: [],
    quiz: {
      passingScore: 70,
      sampleSize: 3,
      questions: [
        { id: 'Q1', type: 'multiple-choice', concept: 'objective', question: 'Objective choice', explanation: 'Objective feedback', correctOptionIds: ['a'] },
        { id: 'Q2', type: 'numeric', concept: 'objective', question: 'Objective number', explanation: 'Objective feedback', answer: 42, tolerance: 0, unit: 'units' },
        {
          id: 'Q3', type: 'constructed-response', concept: 'formative', question: 'Formative response', explanation: 'Formative feedback', modelAnswer: 'Model answer',
          rubric: [{ criterion: 'First criterion', points: 1.5 }, { criterion: 'Second criterion', points: 0.25 }],
        },
      ],
    },
  };
}

function mixedAttempt(lesson, responses) {
  const result = scoreAttempt(lesson, responses, lesson.quiz.questions);
  return {
    result,
    attempt: {
      passed: result.passed,
      score: result.percent,
      earned: result.earned,
      possible: result.possible,
      completedAt: VALID_DATE,
      questionIds: lesson.quiz.questions.map((question) => question.id),
      conceptScores: result.conceptScores,
      selfAssessed: result.selfAssessed,
      objective: result.objective,
    },
  };
}

const OBJECTIVE_PASS_RESPONSES = {
  Q1: 'a',
  Q2: 42,
  Q3: { response: '', criteria: [false, false] },
};
const FORMATIVE_RESCUE_RESPONSES = {
  Q1: 'a',
  Q2: 0,
  Q3: { response: 'A formative response with self-awarded points', criteria: [true, true] },
};

test('scoreAttempt separates objective completion from fractional formative feedback', () => {
  const lesson = objectiveFixture();
  const objectivePass = mixedAttempt(lesson, OBJECTIVE_PASS_RESPONSES).result;
  assert.equal(objectivePass.passed, false, 'The inclusive formative ratio is below threshold');
  assert.equal(objectivePass.objective.passed, true);
  assert.equal(objectivePass.objective.earned, 2);
  assert.equal(objectivePass.objective.possible, 2);
  assert.equal(objectivePass.formative.earned, 0);
  assert.equal(objectivePass.formative.possible, 1.75);
  assert.equal(objectivePass.formative.passed, undefined, 'Formative feedback has no independent pass claim');

  const formativeRescue = mixedAttempt(lesson, FORMATIVE_RESCUE_RESPONSES).result;
  assert.equal(formativeRescue.passed, true, 'Self-awarded points make only the inclusive ratio pass');
  assert.equal(formativeRescue.objective.passed, false);
  assert.equal(formativeRescue.objective.score, 50);
  assert.equal(formativeRescue.formative.earned, 1.75);
  assert.equal(formativeRescue.formative.score, 100);
});

test('mixed samples complete on objective evidence only and round-trip that boundary', () => {
  const lesson = objectiveFixture();
  const objectivePass = mixedAttempt(lesson, OBJECTIVE_PASS_RESPONSES);
  assert.ok(objectivePass.attempt.objective, 'Objective completion evidence must be produced by the scorer');
  const recorded = recordQuizAttempt(createProgress(), lesson.id, objectivePass.attempt, lesson);
  assert.equal(recorded.completedLessons.includes(lesson.id), true);
  assert.equal(recorded.completionEvidence[lesson.id].passed, false, 'Overall formative failure remains visible');
  assert.equal(recorded.completionEvidence[lesson.id].objective.passed, true);
  assert.equal(recorded.completionEvidence[lesson.id].selfAssessed, true);
  const restored = importProgress(exportProgress(recorded, [lesson], VALID_DATE), [lesson]);
  assert.equal(restored.completedLessons.includes(lesson.id), true);
  assert.equal(restored.completionEvidence[lesson.id].objective.passed, true);

  const formativeRescue = mixedAttempt(lesson, FORMATIVE_RESCUE_RESPONSES);
  assert.ok(formativeRescue.attempt.objective);
  const rejected = recordQuizAttempt(createProgress(), lesson.id, formativeRescue.attempt, lesson);
  assert.equal(rejected.completedLessons.includes(lesson.id), false);
  assert.equal(rejected.quizAttempts[lesson.id][0].passed, true);
  assert.equal(rejected.quizAttempts[lesson.id][0].objective.passed, false);
  const fabricated = JSON.parse(JSON.stringify(rejected));
  fabricated.completedLessons.push(lesson.id);
  fabricated.completionEvidence[lesson.id] = formativeRescue.attempt;
  assert.throws(() => exportProgress(fabricated, [lesson], VALID_DATE), /objective|completion|evidence/i);
});

test('mixed samples require coherent explicit objective evidence unless full marks make it inferable', () => {
  const lesson = objectiveFixture();
  const missing = mixedAttempt(lesson, FORMATIVE_RESCUE_RESPONSES).attempt;
  delete missing.objective;
  assert.throws(() => recordQuizAttempt(createProgress(), lesson.id, missing, lesson), /objective|completion|evidence/i);

  const contradictory = mixedAttempt(lesson, FORMATIVE_RESCUE_RESPONSES).attempt;
  assert.ok(contradictory.objective);
  contradictory.objective.passed = true;
  assert.throws(() => recordQuizAttempt(createProgress(), lesson.id, contradictory, lesson), /objective|pass|ratio/i);

  const wrongPossible = mixedAttempt(lesson, OBJECTIVE_PASS_RESPONSES).attempt;
  assert.ok(wrongPossible.objective);
  wrongPossible.objective.possible = 99;
  assert.throws(() => recordQuizAttempt(createProgress(), lesson.id, wrongPossible, lesson), /objective|possible|total/i);
});
