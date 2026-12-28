import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import {
  STORAGE_KEY,
  canAccessLesson,
  completeMilestone,
  computeProgress,
  createProgress,
  exportProgress,
  importProgress,
  recordQuizAttempt as recordQuizAttemptWithLesson,
  recordCapstoneResult,
  recordCaseSelection,
  recordProposalReview,
  recordNanoProject,
  loadProgressResult,
} from '../js/progress.js';
import { certificateEligible } from '../js/study-tools.js';

const lessons = [
  { id: 'ST-101-01', number: 1, prerequisites: [] },
  { id: 'ST-101-02', number: 2, prerequisites: ['ST-101-01'] },
  { id: 'ST-101-03', number: 3, prerequisites: ['ST-101-02'] },
];

const root = resolve(import.meta.dirname, '..');
const capstone = JSON.parse(readFileSync(resolve(root, 'capstone.json'), 'utf8'));
const capstoneCourse = {
  course: { title: 'Systems Thinking & Design' },
  capstone,
  levels: [{ id: 'PhD', lessons: [
    { id: 'ST-PHD-29', number: 29, prerequisites: [], quiz: { passingScore: 80 } },
    { id: 'ST-PHD-30', number: 30, prerequisites: ['ST-PHD-29'], casePacks: ['northstar', 'aster', 'meridian'], quiz: { passingScore: 80 } },
  ] }],
};
const recordQuizAttempt = (progress, lessonId, attempt, lessonList = lessons) => recordQuizAttemptWithLesson(progress, lessonId, attempt, lessonList.find((lesson) => lesson.id === lessonId));
const capstoneScores = Object.fromEntries(capstone.rubric.criteria.map((criterion) => [criterion.id, 4]));
const nanoProjects = JSON.parse(readFileSync(resolve(root, 'nano-projects.json'), 'utf8'));
const phdNanoSpec = nanoProjects.find((spec) => spec.id === 'PhD');
const validNanoEvidence = (spec, overrides = {}) => ({
  completedAt: '2026-12-27T00:00:00Z',
  artifacts: Object.fromEntries(spec.requiredArtifactFields.map((field) => [field.id, `Fixture ${field.label} (test data)`])),
  confirmations: Object.fromEntries(spec.checklist.map((item) => [item.id, true])),
  ...overrides,
});
const validProposal = () => ({
  status: 'approved',
  proposalArtifact: 'Proposal dossier with architecture options, evaluation plan, and risk appendix',
  panelFeedback: 'Fixture panel feedback with architecture, risk, and economic challenges',
  revisionLog: 'Fixture revision log recording responses, decisions, and unresolved disagreements',
  reviewedAt: '2026-12-27T00:00:00Z',
  reviewer: { name: 'Fixture Reviewer (test data)', role: 'Not independent human review' },
  localAttestation: true,
  attestationStatus: 'unverified-local',
});
const capstoneBaseProgress = () => {
  const progress = recordProposalReview(
    recordQuizAttempt(createProgress(), 'ST-PHD-29', { passed: true, score: 100, earned: 1, possible: 1, completedAt: '2026-12-27T00:00:00Z' }, capstoneCourse.levels[0].lessons),
    validProposal(),
    capstoneCourse.levels[0].lessons,
  );
  progress.selectedCase = { id: 'aster', label: 'Aster Health', source: 'course-pack' };
  return progress;
};
const validCapstoneOptions = (overrides = {}) => ({
  reviewer: 'Dr Review',
  reviewedAt: '2026-12-27T00:00:00Z',
  criticalIssue: false,
  dossierArtifacts: Object.fromEntries(capstone.dossierRequirements.map((requirement) => [
    requirement.id,
    `Fixture ${requirement.id} dossier artifact/reference with inspectable evidence (test data)`,
  ])),
  defenceArtifact: 'Fixture recorded 10-minute defence artifact/reference (test data)',
  defenceDurationMinutes: 10,
  reviewerFeedback: 'Fixture reviewer feedback addressing architecture, evidence, risk, and economics (test data)',
  revisionLog: 'Fixture capstone revision log recording feedback responses and decision rationale (test data)',
  localAttestation: true,
  attestationStatus: 'unverified-local',
  independentVerification: 'external-required',
  ...overrides,
});

test('progress uses the unique storage key and all-lesson denominator', () => {
  const progress = createProgress();
  progress.completedLessons.push('ST-101-01');
  assert.equal(STORAGE_KEY, 'systemsThinkingCourseProgress');
  assert.deepEqual(computeProgress(progress, lessons), { completed: 1, total: 3, percent: 33 });
});

test('only a passing attempt completes a lesson', () => {
  let progress = createProgress();
  progress = recordQuizAttempt(progress, 'ST-101-01', { passed: false, score: 40, completedAt: '2026-12-27T00:00:00Z' });
  assert.deepEqual(progress.completedLessons, []);
  assert.equal(progress.quizAttempts['ST-101-01'].length, 1);
  progress = recordQuizAttempt(progress, 'ST-101-01', { passed: true, score: 80, completedAt: '2026-12-27T00:01:00Z' });
  assert.deepEqual(progress.completedLessons, ['ST-101-01']);
  assert.equal(progress.quizAttempts['ST-101-01'].length, 2);
});

test('prerequisites are enforced for every navigation source', () => {
  assert.equal(canAccessLesson('ST-101-01', lessons, []), true);
  assert.equal(canAccessLesson('ST-101-02', lessons, []), false);
  assert.equal(canAccessLesson('ST-101-02', lessons, ['ST-101-01']), true);
  assert.equal(canAccessLesson('ST-101-03', lessons, ['ST-101-01']), false);
  assert.equal(canAccessLesson('ST-101-03', lessons, ['ST-101-01', 'ST-101-02']), true);
  assert.equal(canAccessLesson('UNKNOWN', lessons, ['ST-101-01']), false);
});

test('export and import round-trip valid progress and reject tampering', () => {
  const progress = recordQuizAttempt(createProgress(), 'ST-101-01', { passed: true, score: 100, completedAt: '2026-12-27T00:00:00Z' });
  progress.notes['ST-101-01'] = 'Review provenance';
  const text = exportProgress(progress, lessons, '2026-12-27T00:02:00Z');
  const restored = importProgress(text, lessons);
  assert.deepEqual(restored.completedLessons, ['ST-101-01']);
  assert.equal(restored.notes['ST-101-01'], 'Review provenance');
  assert.throws(() => importProgress('{"format":"other"}', lessons), /format/i);
  assert.throws(() => importProgress('{"format":"systems-thinking-progress","version":1,"courseId":"systems-thinking","progress":{"version":1,"completedLessons":["UNKNOWN"]}}', lessons), /unknown lesson/i);
  assert.throws(() => importProgress('{"format":"systems-thinking-progress","version":1,"courseId":"systems-thinking","progress":{"version":1,"completedLessons":[],"__proto__":{"polluted":true}}}', lessons), /unsafe/i);
});

test('formative self-assessment flags are preserved and validated', () => {
  const progress = recordQuizAttempt(createProgress(), 'ST-101-01', { passed: true, score: 80, selfAssessed: true, completedAt: '2026-12-27T00:00:00Z' });
  assert.equal(progress.quizAttempts['ST-101-01'][0].selfAssessed, true);
  const restored = importProgress(exportProgress(progress, lessons), lessons);
  assert.equal(restored.quizAttempts['ST-101-01'][0].selfAssessed, true);
  assert.throws(() => recordQuizAttempt(createProgress(), 'ST-101-01', { passed: true, score: 80, selfAssessed: 'yes' }), /selfAssessed/);
});

test('review schedule metadata round-trips and validates intervals', () => {
  const progress = createProgress();
  progress.reviewSchedule = {
    'ST-101-01-Q1': { intervalDays: 1, repetitions: 1, dueAt: '2026-12-28T00:00:00.000Z', lastReviewed: '2026-12-27T00:00:00.000Z' },
  };
  const restored = importProgress(exportProgress(progress, lessons), lessons);
  assert.equal(restored.reviewSchedule['ST-101-01-Q1'].intervalDays, 1);
  const tampered = JSON.parse(exportProgress(progress, lessons));
  tampered.progress.reviewSchedule['ST-101-01-Q1'].intervalDays = 99;
  assert.throws(() => importProgress(JSON.stringify(tampered), lessons), /interval/i);

  for (const inconsistent of [
    { intervalDays: 1, repetitions: 0, dueAt: '2026-12-28T00:00:00.000Z', lastReviewed: '2026-12-27T00:00:00.000Z' },
    { intervalDays: 0, repetitions: 1, dueAt: '2026-12-27T00:00:00.000Z', lastReviewed: '2026-12-27T00:00:00.000Z' },
    { intervalDays: 1, repetitions: 1, dueAt: '2026-12-29T00:00:00.000Z', lastReviewed: '2026-12-27T00:00:00.000Z' },
  ]) {
    const invalid = JSON.parse(exportProgress(progress, lessons));
    invalid.progress.reviewSchedule['ST-101-01-Q1'] = inconsistent;
    assert.throws(() => importProgress(JSON.stringify(invalid), lessons), /interval|due date|inconsistent/i);
  }
});

test('nano-project milestone is validated, completed once, and preserved on import', () => {
  const phdLessons = [
    { id: 'ST-PHD-28', number: 28, prerequisites: [], quiz: { passingScore: 80 } },
    { id: 'ST-PHD-29', number: 29, prerequisites: ['ST-PHD-28', 'ST-NANO'], quiz: { passingScore: 80 } },
  ];
  let progress = recordQuizAttempt(createProgress(), 'ST-PHD-28', { passed: true, score: 100, earned: 1, possible: 1, completedAt: '2026-12-27T00:00:00Z' }, phdLessons);
  assert.equal(canAccessLesson('ST-PHD-29', phdLessons, progress.completedLessons), false);
  assert.throws(() => completeMilestone(progress, 'ST-NANO'), /artifact|evidence/i);
  const evidence = validNanoEvidence(phdNanoSpec);
  progress = completeMilestone(progress, 'ST-NANO', evidence, phdNanoSpec);
  progress = completeMilestone(progress, 'ST-NANO', evidence, phdNanoSpec);
  assert.deepEqual(progress.completedLessons, ['ST-PHD-28', 'ST-NANO']);
  assert.equal(canAccessLesson('ST-101-02', lessons, progress.completedLessons), false);
  assert.equal(canAccessLesson('ST-PHD-29', phdLessons, progress.completedLessons), true);
  const restored = importProgress(exportProgress(progress, phdLessons, undefined, null, [phdNanoSpec]), phdLessons, null, [phdNanoSpec]);
  assert.deepEqual(restored.completedLessons, ['ST-PHD-28', 'ST-NANO']);
  assert.ok(restored.milestoneEvidence);
  assert.deepEqual(restored.nanoProjects.PhD, evidence);
  assert.throws(() => completeMilestone(createProgress(), 'OTHER-MILESTONE'), /milestone/i);
});

test('retaking a passed lesson cannot invalidate downstream completion chronology', () => {
  let progress = recordQuizAttempt(createProgress(), 'ST-101-01', { passed: true, score: 100, completedAt: '2026-12-27T00:00:00Z' });
  progress = recordQuizAttempt(progress, 'ST-101-02', { passed: true, score: 100, completedAt: '2026-12-27T00:01:00Z' });
  progress = recordQuizAttempt(progress, 'ST-101-03', { passed: true, score: 100, completedAt: '2026-12-27T00:02:00Z' });
  const retaken = recordQuizAttempt(progress, 'ST-101-01', { passed: true, score: 100, completedAt: '2026-12-27T00:05:00Z' });
  assert.equal(retaken.completionEvidence['ST-101-01'].completedAt, '2026-12-27T00:00:00Z');
  assert.equal(retaken.quizAttempts['ST-101-01'].length, 2);
  const restored = importProgress(exportProgress(retaken, lessons, '2026-12-27T00:06:00Z'), lessons);
  assert.deepEqual(restored.completedLessons, ['ST-101-01', 'ST-101-02', 'ST-101-03']);
  assert.equal(restored.completionEvidence['ST-101-01'].completedAt, '2026-12-27T00:00:00Z');
});

test('downstream evidence locks case, proposal, and nano evidence against invalidating overwrites', () => {
  const recorded = recordCapstoneResult(capstoneBaseProgress(), capstone, capstoneScores, validCapstoneOptions());
  assert.throws(
    () => recordCaseSelection(recorded, { id: 'northstar', label: 'Northstar Logistics', source: 'course-pack' }, capstoneCourse.levels[0].lessons),
    /case|capstone/i,
  );
  assert.doesNotThrow(() => recordCaseSelection(recorded, { id: 'aster', label: 'Aster Health', source: 'course-pack' }, capstoneCourse.levels[0].lessons));
  assert.throws(
    () => recordProposalReview(recorded, validProposal(), capstoneCourse.levels[0].lessons),
    /proposal|capstone/i,
  );

  const nanoProgress = importProgress(exportProgress(
    (() => {
      let value = recordQuizAttempt(createProgress(), 'ST-PHD-28', { passed: true, score: 100, completedAt: '2026-12-27T00:00:00Z' }, [
        { id: 'ST-PHD-28', number: 28, prerequisites: [], quiz: { passingScore: 80 } },
      ]);
      return completeMilestone(value, 'ST-NANO', validNanoEvidence(phdNanoSpec), phdNanoSpec);
    })(),
    [{ id: 'ST-PHD-28', number: 28, prerequisites: [], quiz: { passingScore: 80 } }],
    '2026-12-27T00:05:00Z',
    null,
    nanoProjects,
  ), [{ id: 'ST-PHD-28', number: 28, prerequisites: [], quiz: { passingScore: 80 } }], null, nanoProjects);
  const changed = validNanoEvidence(phdNanoSpec, { completedAt: '2026-12-27T00:04:00Z' });
  assert.throws(
    () => completeMilestone(nanoProgress, 'ST-NANO', changed, phdNanoSpec),
    /already recorded|cannot be overwritten/i,
  );
  assert.doesNotThrow(() => completeMilestone(nanoProgress, 'ST-NANO', validNanoEvidence(phdNanoSpec), phdNanoSpec));
});

test('Lesson 30 ordinary attempts cannot predate recorded proposal evidence', () => {
  const base = capstoneBaseProgress();
  assert.throws(
    () => recordQuizAttempt(base, 'ST-PHD-30', { passed: true, score: 100, completedAt: '2026-12-26T00:00:00Z' }, capstoneCourse.levels[0].lessons),
    /chronolog|before|proposal/i,
  );
});

test('ST-201-07 requires NP1 case-canvas evidence in addition to ST-101-06', () => {
  const partialLessons = [
    { id: 'ST-101-06', number: 6, prerequisites: [], quiz: { passingScore: 60 } },
    { id: 'ST-201-07', number: 7, prerequisites: ['ST-101-06'], artifactPrerequisites: ['101'], quiz: { passingScore: 70 } },
  ];
  const spec = nanoProjects.find((item) => item.id === '101');
  let progress = recordQuizAttempt(createProgress(), 'ST-101-06', { passed: true, score: 100, earned: 1, possible: 1, completedAt: '2026-12-27T00:00:00Z' }, partialLessons);
  assert.equal(canAccessLesson('ST-201-07', partialLessons, progress), false, 'ST-201-07 must wait for NP1 case-canvas evidence');
  assert.throws(
    () => recordQuizAttempt(progress, 'ST-201-07', { passed: true, score: 100, earned: 1, possible: 1, completedAt: '2026-12-27T00:01:00Z' }, partialLessons),
    /NP1|101|nano-project/i,
  );
  progress = recordNanoProject(progress, '101', validNanoEvidence(spec), spec);
  assert.equal(canAccessLesson('ST-201-07', partialLessons, progress), true);
});

test('ST-PHD-25 requires NP4 nano-project evidence in addition to ST-401-24', () => {
  const partialLessons = [
    { id: 'ST-401-24', number: 24, prerequisites: [], quiz: { passingScore: 80 } },
    { id: 'ST-PHD-25', number: 25, prerequisites: ['ST-401-24'], artifactPrerequisites: ['401'], quiz: { passingScore: 80 } },
  ];
  const spec = nanoProjects.find((item) => item.id === '401');
  let progress = recordQuizAttempt(createProgress(), 'ST-401-24', { passed: true, score: 100, earned: 1, possible: 1, completedAt: '2026-12-27T00:00:00Z' }, partialLessons);
  assert.equal(canAccessLesson('ST-PHD-25', partialLessons, progress), false, 'ST-PHD-25 must wait for NP4 evidence');
  progress = recordNanoProject(progress, '401', validNanoEvidence(spec), spec);
  assert.equal(canAccessLesson('ST-PHD-25', partialLessons, progress), true);
  const baseOnly = recordQuizAttempt(createProgress(), 'ST-401-24', { passed: true, score: 100, earned: 1, possible: 1, completedAt: '2026-12-27T00:00:00Z' }, partialLessons);
  assert.throws(
    () => recordQuizAttempt(baseOnly, 'ST-PHD-25', { passed: true, score: 100, earned: 1, possible: 1, completedAt: '2026-12-27T00:01:00Z' }, partialLessons),
    /NP4|ST-PHD-25|nano-project 401/i,
    'Direct recording must require NP4 evidence',
  );
  const lateNano = recordQuizAttempt(createProgress(), 'ST-401-24', { passed: true, score: 100, earned: 1, possible: 1, completedAt: '2026-12-27T00:00:00Z' }, partialLessons);
  const lateNanoProgress = recordNanoProject(lateNano, '401', validNanoEvidence(spec, { completedAt: '2026-12-27T00:05:00Z' }), spec);
  assert.throws(
    () => recordQuizAttempt(lateNanoProgress, 'ST-PHD-25', { passed: true, score: 100, earned: 1, possible: 1, completedAt: '2026-12-27T00:01:00Z' }, partialLessons),
    /chronolog|before|nano-project 401/i,
    'ST-PHD-25 attempt cannot predate NP4 evidence',
  );
  const withNano = recordQuizAttempt(progress, 'ST-PHD-25', { passed: true, score: 100, earned: 1, possible: 1, completedAt: '2026-12-27T00:01:00Z' }, partialLessons);
  withNano.nanoProjects = {};
  assert.throws(() => exportProgress(withNano, partialLessons, '2026-12-27T00:02:00Z', null, [spec]), /NP4|ST-PHD-25|401|nano-project/i);
});

test('nested concept score objects round-trip without export or reload loss', () => {
  const progress = recordQuizAttempt(createProgress(), 'ST-101-01', {
    passed: true,
    score: 100,
    completedAt: '2026-12-27T00:00:00Z',
    conceptScores: { context: { earned: 1, possible: 1, percent: 100 } },
  });
  const restored = importProgress(exportProgress(progress, lessons), lessons);
  assert.deepEqual(restored.quizAttempts['ST-101-01'][0].conceptScores.context, { earned: 1, possible: 1, percent: 100 });
});

test('invalid stored progress returns an error and preserves a raw backup', () => {
  const writes = {};
  const storage = {
    getItem: () => '{not-valid-json',
    setItem: (key, value) => { writes[key] = value; },
  };
  const { progress, error } = loadProgressResult(storage, lessons);
  assert.match(error.message, /JSON|progress/i);
  assert.deepEqual(progress.completedLessons, []);
  assert.equal(writes[`${STORAGE_KEY}:invalid-backup`], '{not-valid-json');
});

test('import rejects fabricated completions without passing evidence', () => {
  const wrapper = {
    format: 'systems-thinking-progress',
    version: 1,
    courseId: 'systems-thinking',
    exportedAt: '2026-12-27T00:00:00Z',
    progress: {
      version: 1,
      completedLessons: ['ST-101-01', 'ST-101-02', 'ST-NANO'],
      quizAttempts: {},
      notes: {},
      currentLessonId: null,
      reviewQueue: [],
      reviewSchedule: {},
      theme: 'light',
      lastVisited: null,
    },
  };
  assert.throws(() => importProgress(JSON.stringify(wrapper), lessons), /evidence|passing attempt|milestone/i);
});

test('ordinary quiz passage never completes the independent capstone or unlocks its certificate', () => {
  const progress = recordQuizAttempt(capstoneBaseProgress(), 'ST-PHD-30', { passed: true, score: 100, completedAt: '2026-12-27T00:00:00Z' }, capstoneCourse.levels[0].lessons);
  assert.equal(progress.completedLessons.includes('ST-PHD-30'), false);
  assert.equal(progress.quizAttempts['ST-PHD-30'].length, 1);
  assert.equal(certificateEligible(progress, capstoneCourse), false);
});

test('capstone result requires unverified local attestation and preserves review evidence', () => {
  assert.throws(() => recordCapstoneResult(capstoneBaseProgress(), capstone, capstoneScores, validCapstoneOptions({ localAttestation: false })), /attestation|independent/i);
  const progress = recordCapstoneResult(capstoneBaseProgress(), capstone, capstoneScores, validCapstoneOptions());
  assert.equal(progress.completedLessons.includes('ST-PHD-30'), false, 'Local attestation records evidence but cannot complete the independent capstone');
  assert.equal(progress.capstoneResult.reviewer, 'Dr Review');
  assert.equal(progress.capstoneResult.passed, true);
  assert.equal(progress.capstoneResult.attestationStatus, 'unverified-local');
  assert.equal(progress.capstoneResult.independentVerification, 'external-required');
  assert.equal(certificateEligible(progress, capstoneCourse), false, 'A partial-course fixture must not issue a certificate');
  const restored = importProgress(exportProgress(progress, capstoneCourse.levels[0].lessons), capstoneCourse.levels[0].lessons);
  assert.equal(restored.capstoneResult.reviewer, 'Dr Review');
});

test('capstone evidence cannot bypass the rubric on import or certificate eligibility', () => {
  const progress = recordCapstoneResult(capstoneBaseProgress(), capstone, capstoneScores, validCapstoneOptions());
  const wrapper = JSON.parse(exportProgress(progress, capstoneCourse.levels[0].lessons));
  wrapper.progress.capstoneResult.total = 0;
  wrapper.progress.capstoneResult.riskScore = 0;
  assert.throws(() => importProgress(JSON.stringify(wrapper), capstoneCourse.levels[0].lessons, capstone), /capstone|pass rule|total|risk/i);
  const invalid = { ...progress, capstoneResult: { ...progress.capstoneResult, total: 0, riskScore: 0 } };
  assert.equal(certificateEligible(invalid, { ...capstoneCourse, capstone }), false);
});

test('capstone score evidence is validated even with the original import signature', () => {
  const progress = recordCapstoneResult(capstoneBaseProgress(), capstone, capstoneScores, validCapstoneOptions());
  const wrapper = JSON.parse(exportProgress(progress, capstoneCourse.levels[0].lessons));
  wrapper.progress.capstoneResult.scores.C1 = 0;
  wrapper.progress.capstoneResult.total = 20;
  assert.throws(() => importProgress(JSON.stringify(wrapper), capstoneCourse.levels[0].lessons), /capstone|pass rule|score|zero/i);
  assert.equal(certificateEligible({ ...progress, capstoneResult: { ...progress.capstoneResult, scores: { ...progress.capstoneResult.scores, C1: 0 }, total: 20 } }, capstoneCourse), false);
});

test('import rejects completed lessons without prerequisite closure', () => {
  const wrapper = {
    format: 'systems-thinking-progress', version: 1, courseId: 'systems-thinking', exportedAt: '2026-12-27T00:00:00Z',
    progress: { ...createProgress(), completedLessons: ['ST-101-02'], quizAttempts: { 'ST-101-02': [{ passed: true, score: 100, completedAt: '2026-12-27T00:00:00Z' }] } },
  };
  assert.throws(() => importProgress(JSON.stringify(wrapper), lessons), /prerequisite/i);
});

test('partial-course imports cannot ignore an absent prerequisite', () => {
  const attempt = { passed: true, score: 100, completedAt: '2026-12-27T00:00:00Z' };
  const wrapper = {
    format: 'systems-thinking-progress', version: 1, courseId: 'systems-thinking', exportedAt: '2026-12-27T00:00:00Z',
    progress: { ...createProgress(), completedLessons: ['ST-101-02'], quizAttempts: { 'ST-101-02': [attempt] }, completionEvidence: { 'ST-101-02': attempt } },
  };
  const partialLessons = [lessons[1]];
  assert.throws(() => importProgress(JSON.stringify(wrapper), partialLessons), /prerequisite/i);
});

test('milestone evidence cannot bypass Lesson 28 in partial courses', () => {
  const phdLessons = [{ id: 'ST-PHD-28', number: 28, prerequisites: [], quiz: { passingScore: 80 } }];
  const attempt = { passed: true, score: 100, earned: 1, possible: 1, completedAt: '2026-12-27T00:00:00Z' };
  let milestoneOnly = recordQuizAttempt(createProgress(), 'ST-PHD-28', attempt, phdLessons);
  milestoneOnly = completeMilestone(milestoneOnly, 'ST-NANO', validNanoEvidence(phdNanoSpec), phdNanoSpec);
  const missingAnchor = { ...milestoneOnly, completedLessons: ['ST-NANO'], quizAttempts: {}, completionEvidence: {}, currentLessonId: null, lastVisited: null };
  assert.throws(() => exportProgress(missingAnchor, [], undefined, null, [phdNanoSpec]), /ST-PHD-28|prerequisite/i);
  const partialCourse = { course: { title: 'Systems Thinking & Design' }, nanoProjects: [phdNanoSpec], levels: [{ id: '101', lessons: [{ id: 'ST-101-01', number: 1, prerequisites: [], casePacks: ['northstar'] }] }] };
  const progress = { ...milestoneOnly, completedLessons: ['ST-101-01', 'ST-NANO'], quizAttempts: { 'ST-101-01': [attempt] }, completionEvidence: { 'ST-101-01': attempt }, currentLessonId: null };
  assert.equal(certificateEligible(progress, partialCourse), false);
});

test('passing evidence survives rolling attempt history and export/import', () => {
  let progress = recordQuizAttempt(createProgress(), 'ST-101-01', { passed: true, score: 100, completedAt: '2026-12-27T00:00:00Z' });
  for (let index = 0; index < 50; index += 1) {
    progress = recordQuizAttempt(progress, 'ST-101-01', { passed: false, score: 0, completedAt: `2026-12-27T00:01:${String(index).padStart(2, '0')}Z` });
  }
  assert.equal(progress.quizAttempts['ST-101-01'].length, 50);
  const restored = importProgress(exportProgress(progress, lessons), lessons);
  assert.equal(restored.completedLessons.includes('ST-101-01'), true);
  assert.equal(restored.completionEvidence['ST-101-01'].passed, true);
  assert.equal(restored.quizAttempts['ST-101-01'].length, 50);
});

test('import rejects an ordinary pass flag contradicted by its score', () => {
  const gradedLessons = [{ id: 'ST-101-01', number: 1, prerequisites: [], quiz: { passingScore: 60 } }];
  const wrapper = {
    format: 'systems-thinking-progress', version: 1, courseId: 'systems-thinking', exportedAt: '2026-12-27T00:00:00Z',
    progress: { ...createProgress(), completedLessons: ['ST-101-01'], quizAttempts: { 'ST-101-01': [{ passed: true, score: 0, completedAt: '2026-12-27T00:00:00Z' }] } },
  };
  assert.throws(() => importProgress(JSON.stringify(wrapper), gradedLessons), /pass|score|ratio/i);
});

test('raw earned/possible evidence preserves the rounded pass boundary', () => {
  const gradedLessons = [{ id: 'ST-101-01', number: 1, prerequisites: [], quiz: { passingScore: 60 } }];
  const attempt = { passed: false, score: 60, earned: 119, possible: 200, completedAt: '2026-12-27T00:00:00Z' };
  const wrapper = {
    format: 'systems-thinking-progress', version: 1, courseId: 'systems-thinking', exportedAt: '2026-12-27T00:00:00Z',
    progress: { ...createProgress(), completedLessons: [], quizAttempts: { 'ST-101-01': [attempt] } },
  };
  assert.doesNotThrow(() => importProgress(JSON.stringify(wrapper), gradedLessons));
  const impossible = JSON.parse(JSON.stringify(wrapper));
  impossible.progress.quizAttempts['ST-101-01'][0].passed = true;
  assert.throws(() => importProgress(JSON.stringify(impossible), gradedLessons), /pass|score|ratio/i);
});

test('objective completion preserves the unrounded 119/200 pass boundary', () => {
  const questions = Array.from({ length: 200 }, (_, index) => ({
    id: `Q${index}`,
    type: 'numeric',
    concept: 'boundary',
    answer: 1,
    tolerance: 0,
  }));
  const lesson = { id: 'ST-101-01', number: 1, prerequisites: [], quiz: { passingScore: 60, sampleSize: 200, questions } };
  const attempt = {
    passed: false,
    score: 60,
    earned: 119,
    possible: 200,
    completedAt: '2026-12-27T00:00:00Z',
    questionIds: questions.map((question) => question.id),
    conceptScores: {},
    objective: { earned: 119, possible: 200, score: 60, passed: false, conceptScores: {} },
  };
  const recorded = recordQuizAttempt(createProgress(), lesson.id, attempt, [lesson]);
  assert.equal(recorded.completedLessons.includes(lesson.id), false);
  assert.equal(recorded.quizAttempts[lesson.id][0].objective.score, 60);
  assert.equal(recorded.quizAttempts[lesson.id][0].objective.passed, false);
  const contradictory = JSON.parse(JSON.stringify(attempt));
  contradictory.objective.passed = true;
  assert.throws(() => recordQuizAttempt(createProgress(), lesson.id, contradictory, [lesson]), /objective|pass|ratio/i);
});

test('capstone local attestation is persisted and verified-independent claims are rejected', () => {
  const progress = recordCapstoneResult(capstoneBaseProgress(), capstone, capstoneScores, validCapstoneOptions());
  const wrapper = JSON.parse(exportProgress(progress, capstoneCourse.levels[0].lessons));
  assert.equal(wrapper.progress.capstoneResult.localAttestation, true);
  assert.equal(wrapper.progress.capstoneResult.attestationStatus, 'unverified-local');
  assert.equal(wrapper.progress.capstoneResult.independentVerification, 'external-required');
  const missing = JSON.parse(JSON.stringify(wrapper));
  delete missing.progress.capstoneResult.localAttestation;
  assert.throws(() => importProgress(JSON.stringify(missing), capstoneCourse.levels[0].lessons, capstone), /attestation|independent/i);
  const present = JSON.parse(JSON.stringify(missing));
  present.progress.capstoneResult.localAttestation = true;
  assert.doesNotThrow(() => importProgress(JSON.stringify(present), capstoneCourse.levels[0].lessons, capstone));
  const verified = JSON.parse(JSON.stringify(wrapper));
  verified.progress.capstoneResult.attestationStatus = 'verified-independent';
  assert.throws(() => importProgress(JSON.stringify(verified), capstoneCourse.levels[0].lessons, capstone), /attestation|independent|unverified/i);
});

test('scores-only legacy capstone records are explicitly rejected', () => {
  const progress = capstoneBaseProgress();
  progress.completedLessons.push('ST-PHD-30');
  progress.capstoneResult = {
    reviewer: 'Legacy Reviewer', reviewedAt: '2026-12-27T00:00:00Z', total: 24, riskScore: 4,
    passed: true, independentAttestation: true, noZero: true, criticalIssue: false, scores: capstoneScores,
  };
  const wrapper = {
    format: 'systems-thinking-progress', version: 1, courseId: 'systems-thinking',
    exportedAt: '2026-12-27T00:00:00Z', progress,
  };
  assert.throws(() => importProgress(JSON.stringify(wrapper), capstoneCourse.levels[0].lessons, capstone), /capstone|dossier|attestation|field/i);
  assert.equal(certificateEligible(progress, capstoneCourse), false);
});

test('recording rejects a raw-ratio failure before completing a lesson', () => {
  const gradedLessons = [{ id: 'ST-101-01', number: 1, prerequisites: [], quiz: { passingScore: 60 } }];
  assert.throws(() => recordQuizAttempt(createProgress(), 'ST-101-01', { passed: true, score: 60, earned: 119, possible: 200, completedAt: '2026-12-27T00:00:00Z' }, gradedLessons), /raw ratio|pass flag/i);
});

test('stored progress, export, and certificates require ordinary completion evidence', () => {
  const unsupported = { ...createProgress(), completedLessons: ['ST-101-01'] };
  const storage = { getItem: () => JSON.stringify(unsupported), setItem: () => {} };
  const loaded = loadProgressResult(storage, lessons);
  assert.match(loaded.error?.message ?? '', /passing attempt|evidence/i);
  assert.throws(() => exportProgress(unsupported, lessons), /passing attempt|evidence/i);
  const singleCourse = { course: { title: 'Systems Thinking & Design' }, levels: [{ id: '101', lessons: [lessons[0]] }] };
  assert.equal(certificateEligible(unsupported, singleCourse), false);
});

test('attempt history is bounded and notes are size-limited', () => {
  let progress = createProgress();
  for (let index = 0; index < 60; index += 1) {
    progress = recordQuizAttempt(progress, 'ST-101-01', { passed: false, score: 0, completedAt: `2026-12-27T00:00:${String(index).padStart(2, '0')}Z` });
  }
  assert.equal(progress.quizAttempts['ST-101-01'].length, 50);
  const text = exportProgress(progress, lessons);
  const tampered = JSON.parse(text);
  tampered.progress.notes['ST-101-01'] = 'x'.repeat(6000);
  assert.throws(() => importProgress(JSON.stringify(tampered), lessons), /note/i);
});
