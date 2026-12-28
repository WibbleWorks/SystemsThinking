import { normaliseReviewSchedule } from './review.js';
import { parseEvidenceDate, validEvidenceDate, validPastEvidenceDate } from './evidence-dates.js';
import { validMeaningfulText } from './evidence-text.js';

export { validEvidenceDate } from './evidence-dates.js';
import { capstoneResultPasses, evaluateCapstone, normaliseCapstoneResult } from './capstone-shared.js';

export const STORAGE_KEY = 'systemsThinkingCourseProgress';
export const PROGRESS_FORMAT = 'systems-thinking-progress';
const COURSE_ID = 'systems-thinking';
const MILESTONE_IDS = new Set(['ST-NANO']);
export const NANO_PROJECT_IDS = Object.freeze(['101', '201', '301', '401', 'PhD']);
export const PROPOSAL_ATTESTATION_STATUS = 'unverified-local';
export const COURSE_CASE_LABELS = Object.freeze({
  northstar: 'Northstar Logistics',
  aster: 'Aster Health',
  meridian: 'Meridian Financial',
});
export const NANO_REQUIREMENTS = Object.freeze([
  "Memo states an answerable inquiry question, evidence plan, triangulation, and disconfirming evidence.",
  "Simulation/model critique identifies stocks, flows, delays, sensitivity, validation limits, and non-forecast status.",
  "Externality and anticipatory-governance analysis names affected parties, remedy, stop conditions, and residual risk.",
  "Standards/platform analysis includes winners, losers, portability, and a non-commodity counter-scenario.",
  "Source-quality, provenance, and claim limitations are assessed.",
]);
const NANO_PROJECT_REFERENCES = Object.freeze({
  101: Object.freeze({
    anchorLesson: "ST-101-06",
    artifacts: Object.freeze(['systemProblemBrief', 'eventPatternStructureTable', 'boundaryPerspectiveRegister', 'stockFlowFeedbackSketch', 'systemicProblemStatement', 'evidenceGapRegister', 'tenFieldCaseCanvas']),
    checklist: Object.freeze(['purposeBeneficiaries', 'eventPatternStructure', 'twoBoundaries', 'stockFlowFeedback', 'classification', 'openProblem', 'evidenceGaps', 'crossReference']),
  }),
  201: Object.freeze({
    anchorLesson: "ST-201-12",
    artifacts: Object.freeze(['evidenceLinkedCld', 'archetypeLeverageNote', 'richPictureDissentLog', 'connectedRequirementsTrace', 'optionCardSet', 'optionComparisonRationale']),
    checklist: Object.freeze(['cldEvidence', 'archetypeLeverage', 'richPictureDissent', 'connectedTrace', 'threeGenuineOptions', 'cardCoherence', 'negativeOutcomeVisible']),
  }),
  301: Object.freeze({
    anchorLesson: "ST-301-18",
    artifacts: Object.freeze(['scenarioEvaluation', 'wardleyMap', 'positioningCanvas', 'unitEconomicsModel', 'serviceBlueprint', 'premortemRegister']),
    checklist: Object.freeze(['threeOptionEvaluation', 'realOptionChoice', 'wardleyEvidence', 'cldComplement', 'positioningCanvas', 'unitEconomicsSensitivity', 'blueprintFailurePaths', 'premortemControls']),
  }),
  401: Object.freeze({
    anchorLesson: "ST-401-24",
    artifacts: Object.freeze(['safetyCaseFragment', 'metricTreeGovernance', 'incentiveTeamMap', 'adoptionOperatingPlan', 'evolutionRoadmap', 'portfolioDecisionRecord']),
    checklist: Object.freeze(['safetyCaseDegradedMode', 'metricsGovernance', 'incentiveTeamMap', 'adoptionOperatingPlan', 'conditionalEvolutionRoadmap', 'portfolioDecision']),
  }),
  PhD: Object.freeze({
    anchorLesson: "ST-PHD-28",
    artifacts: Object.freeze(['inquiryQuestionEvidencePlan', 'modelValidationNote', 'externalityGovernanceAnalysis', 'standardsPlatformCounterScenario', 'sourceQualityAssessment']),
    checklist: Object.freeze(['inquiryQuestionEvidencePlan', 'modelValidationCritique', 'externalityGovernance', 'standardsPlatformCounterScenario', 'sourceQualityAssessment']),
  }),
});
const MAX_ATTEMPTS = 50;
const MAX_NOTE_LENGTH = 5000;
const MAX_ARTIFACT_LENGTH = 20000;
const MIN_MEANINGFUL_ARTIFACT_LENGTH = 20;
const UNSAFE_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

export function createProgress() {
  return {
    version: 1,
    completedLessons: [],
    quizAttempts: {},
    completionEvidence: {},
    notes: {},
    currentLessonId: null,
    selectedCase: null,
    reviewQueue: [],
    reviewSchedule: {},
    milestoneEvidence: null,
    nanoProjects: {},
    proposalReview: null,
    capstoneResult: null,
    theme: 'light',
    lastVisited: null,
  };
}

export function completeMilestone(progress, milestoneId, evidence, spec) {
  if (!MILESTONE_IDS.has(milestoneId)) throw new Error(`Unknown milestone: ${milestoneId}`);
  if (!evidence) throw new Error('Milestone artifact evidence is required; checklist clicks alone are insufficient.');
  return recordNanoProject(progress, 'PhD', evidence, spec);
}

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertSafeKeys(value, depth = 0) {
  if (depth > 6 || value === null || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    if (UNSAFE_KEYS.has(key)) throw new Error(`Unsafe progress key: ${key}`);
    assertSafeKeys(child, depth + 1);
  }
}

function assertAllowedFields(value, allowed, label) {
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) throw new Error(`Unsafe or unknown ${label} field: ${key}`);
  }
}

function validText(value, label, maxLength = MAX_ARTIFACT_LENGTH) {
  if (typeof value !== 'string' || !value.trim() || value.length > maxLength) {
    throw new Error(`${label} must be a non-empty string of ${maxLength} characters or fewer.`);
  }
  return value;
}



function validMeaningfulArtifact(value, label) {
  return validMeaningfulText(value, label, { minimum: MIN_MEANINGFUL_ARTIFACT_LENGTH, maximum: MAX_ARTIFACT_LENGTH });
}

function completionPassed(attempt) {
  if (typeof attempt?.objective?.passed === 'boolean') return attempt.objective.passed;
  return attempt?.passed === true && attempt?.selfAssessed !== true;
}

function completionTimestamp(progress, lessonId) {
  if (lessonId === 'ST-NANO') {
    return progress.milestoneEvidence?.completedAt ?? progress.nanoProjects?.PhD?.completedAt ?? null;
  }
  if (lessonId === 'ST-PHD-30') return progress.capstoneResult?.reviewedAt ?? null;
  const evidence = progress.completionEvidence?.[lessonId];
  if (evidence?.completedAt) return evidence.completedAt;
  const passing = (progress.quizAttempts?.[lessonId] ?? []).filter(completionPassed);
  return passing.at(-1)?.completedAt ?? null;
}

function assertChronology(timestamp, prerequisiteTimestamp, label, prerequisite) {
  if (!prerequisiteTimestamp) throw new Error(`${label} requires completion evidence for ${prerequisite}.`);
  validPastEvidenceDate(timestamp, label);
  validPastEvidenceDate(prerequisiteTimestamp, `${prerequisite} completion`);
  if (Date.parse(timestamp) < Date.parse(prerequisiteTimestamp)) {
    throw new Error(`${label} chronology is before ${prerequisite}; evidence cannot predate its prerequisite.`);
  }
}

function assertPrerequisiteChronology(timestamp, lesson, progress, label) {
  for (const prerequisite of lesson.prerequisites ?? []) {
    assertChronology(timestamp, completionTimestamp(progress, prerequisite), label, prerequisite);
  }
}

function assertArtifactChronology(timestamp, lesson, progress, label) {
  for (const projectId of lesson.artifactPrerequisites ?? []) {
    const evidence = progress.nanoProjects?.[projectId];
    if (!evidence) throw new Error(`${label} requires nano-project ${projectId} evidence.`);
    assertChronology(timestamp, evidence.completedAt, label, `${projectId} nano-project`);
  }
}

export function latestCompletionTimestamp(progress, lessons) {
  const timestamps = [];
  for (const lesson of lessons) {
    if (!progress.completedLessons?.includes(lesson.id)) continue;
    const timestamp = completionTimestamp(progress, lesson.id);
    if (timestamp) timestamps.push(parseEvidenceDate(timestamp, `${lesson.id} completion`));
  }
  if (progress.completedLessons?.includes('ST-NANO')) {
    const timestamp = completionTimestamp(progress, 'ST-NANO');
    if (timestamp) timestamps.push(parseEvidenceDate(timestamp, 'ST-NANO completion'));
  }
  for (const evidence of Object.values(progress.nanoProjects ?? {})) {
    if (evidence?.completedAt) timestamps.push(parseEvidenceDate(evidence.completedAt, 'Nano-project completion'));
  }
  if (progress.proposalReview?.reviewedAt) timestamps.push(parseEvidenceDate(progress.proposalReview.reviewedAt, 'Proposal review'));
  if (progress.capstoneResult?.reviewedAt) timestamps.push(parseEvidenceDate(progress.capstoneResult.reviewedAt, 'Capstone local review evidence'));
  return timestamps.length > 0 ? Math.max(...timestamps) : null;
}

function normaliseSpecEntries(spec, key) {
  if (!Array.isArray(spec[key]) || spec[key].length === 0) throw new Error(`Invalid nano-project ${key}.`);
  const ids = new Set();
  for (const entry of spec[key]) {
    if (!isObject(entry)) throw new Error(`Invalid nano-project ${key} entry.`);
    assertAllowedFields(entry, new Set(['id', 'label']), `nano-project ${key}`);
    validText(entry.id, `Nano-project ${key} ID`, 80);
    validText(entry.label, `Nano-project ${key} label`, 500);
    if (ids.has(entry.id)) throw new Error(`Duplicate nano-project ${key} ID: ${entry.id}`);
    ids.add(entry.id);
  }
}

function normaliseNanoProjectSpec(spec) {
  if (!isObject(spec)) throw new Error('Nano-project spec must be an object.');
  assertSafeKeys(spec);
  assertAllowedFields(spec, new Set(['id', 'level', 'anchorLesson', 'title', 'input', 'artifact', 'checklist', 'failureSignatures', 'extension', 'businessEvidenceOptions', 'technicalEvidenceOptions', 'requiredArtifactFields']), 'nano-project spec');
  if (!NANO_PROJECT_IDS.includes(spec.id) || spec.level !== spec.id) throw new Error(`Unknown nano-project ID: ${spec.id}`);
  const reference = NANO_PROJECT_REFERENCES[spec.id];
  if (spec.anchorLesson !== reference.anchorLesson) throw new Error(`Nano-project ${spec.id} anchorLesson does not match the authoritative project.`);
  for (const key of ['anchorLesson', 'title', 'input', 'artifact', 'extension']) validText(spec[key], `Nano-project ${key}`, 1000);
  for (const key of ['failureSignatures', 'businessEvidenceOptions', 'technicalEvidenceOptions']) {
    if (!Array.isArray(spec[key]) || spec[key].some((item) => typeof item !== 'string' || !item.trim())) throw new Error(`Invalid nano-project ${key}.`);
  }
  normaliseSpecEntries(spec, 'checklist');
  normaliseSpecEntries(spec, 'requiredArtifactFields');
  const checklistIds = spec.checklist.map((item) => item.id);
  if (checklistIds.length !== reference.checklist.length || reference.checklist.some((id, index) => checklistIds[index] !== id)) {
    throw new Error(`Nano-project ${spec.id} checklist does not match the authoritative project.`);
  }
  const artifactIds = spec.requiredArtifactFields.map((field) => field.id);
  if (artifactIds.length !== reference.artifacts.length || reference.artifacts.some((id, index) => artifactIds[index] !== id)) {
    throw new Error(`Nano-project ${spec.id} required artifact fields do not match the authoritative project.`);
  }
  if (spec.id === 'PhD') {
    if (spec.checklist.length !== NANO_REQUIREMENTS.length || spec.checklist.some((item, index) => item.label !== NANO_REQUIREMENTS[index])) {
      throw new Error('PhD nano-project requirements do not match the authoritative milestone requirements.');
    }
  }
  return spec;
}

function normaliseNanoProjectSpecs(input) {
  if (input === undefined || input === null) return new Map();
  if (!Array.isArray(input)) throw new Error('Nano-project specs must be an array.');
  const specs = new Map();
  const anchors = new Set();
  for (const spec of input) {
    normaliseNanoProjectSpec(spec);
    if (specs.has(spec.id)) throw new Error(`Duplicate nano-project ID: ${spec.id}`);
    if (anchors.has(spec.anchorLesson)) throw new Error(`Duplicate nano-project anchor: ${spec.anchorLesson}`);
    specs.set(spec.id, spec);
    anchors.add(spec.anchorLesson);
  }
  return specs;
}

export function normaliseNanoProjectEvidence(evidence, spec) {
  normaliseNanoProjectSpec(spec);
  if (!isObject(evidence)) throw new Error(`Nano-project ${spec.id} evidence must be an object with artifacts.`);
  assertSafeKeys(evidence);
  assertAllowedFields(evidence, new Set(['completedAt', 'artifacts', 'confirmations']), 'nano-project evidence');
  const completedAt = validPastEvidenceDate(evidence.completedAt, `Nano-project ${spec.id} completedAt`);
  if (!isObject(evidence.artifacts) || !isObject(evidence.confirmations)) throw new Error(`Nano-project ${spec.id} artifacts and confirmations must be objects.`);
  const artifactIds = new Set(spec.requiredArtifactFields.map((field) => field.id));
  const confirmationIds = new Set(spec.checklist.map((item) => item.id));
  assertAllowedFields(evidence.artifacts, artifactIds, 'nano-project artifact');
  assertAllowedFields(evidence.confirmations, confirmationIds, 'nano-project confirmation');
  const artifacts = {};
  for (const field of spec.requiredArtifactFields) {
    artifacts[field.id] = validMeaningfulText(evidence.artifacts[field.id], `Nano-project ${spec.id} artifact ${field.id}`, {
      minimum: MIN_MEANINGFUL_ARTIFACT_LENGTH,
      maximum: MAX_ARTIFACT_LENGTH,
    });
  }
  const confirmations = {};
  for (const item of spec.checklist) {
    if (evidence.confirmations[item.id] !== true) throw new Error(`Nano-project ${spec.id} confirmation ${item.id} is required.`);
    confirmations[item.id] = true;
  }
  return { completedAt, artifacts, confirmations };
}

export function normaliseProposalReview(review) {
  if (!isObject(review)) throw new Error('Proposal review must be an object.');
  assertSafeKeys(review);
  assertAllowedFields(review, new Set(['status', 'proposalArtifact', 'panelFeedback', 'revisionLog', 'reviewedAt', 'reviewer', 'localAttestation', 'attestationStatus']), 'proposal review');
  if (!['approved', 'revised'].includes(review.status)) throw new Error('Proposal review status must be approved or revised.');
  const clean = {
    status: review.status,
    proposalArtifact: validMeaningfulArtifact(review.proposalArtifact, 'Proposal artifact/reference'),
    panelFeedback: validMeaningfulArtifact(review.panelFeedback, 'Proposal panel feedback'),
    revisionLog: validMeaningfulArtifact(review.revisionLog, 'Proposal revision log'),
    reviewedAt: validPastEvidenceDate(review.reviewedAt, 'Proposal reviewedAt'),
    reviewer: null,
    localAttestation: review.localAttestation,
    attestationStatus: review.attestationStatus,
  };
  if (!isObject(review.reviewer)) throw new Error('Proposal reviewer metadata is required.');
  assertAllowedFields(review.reviewer, new Set(['name', 'role']), 'proposal reviewer');
  clean.reviewer = {
    name: validText(review.reviewer.name, 'Proposal reviewer name', 80),
    role: validText(review.reviewer.role, 'Proposal reviewer role', 160),
  };
  if (review.localAttestation !== true || review.attestationStatus !== PROPOSAL_ATTESTATION_STATUS) {
    throw new Error('Proposal review requires explicit unverified-local attestation; it is not independent human proof.');
  }
  return clean;
}

function hasValidProposalReview(review) {
  try {
    normaliseProposalReview(review);
    return true;
  } catch {
    return false;
  }
}

export function normaliseCaseSelection(selection, lessons = null) {
  if (!isObject(selection)) throw new Error('Selected case must be an object.');
  assertSafeKeys(selection);
  const ownCase = selection.source === 'own-organisation';
  assertAllowedFields(selection, new Set(ownCase
    ? ['id', 'label', 'source', 'authorisedSanitised', 'equivalentProtections', 'attestationStatus']
    : ['id', 'label', 'source']), 'selected case');
  const label = validText(selection.label, 'Selected case label', 120);
  if (ownCase) {
    if (selection.id !== 'own-organisation' || selection.authorisedSanitised !== true || selection.equivalentProtections !== true || selection.attestationStatus !== PROPOSAL_ATTESTATION_STATUS) {
      throw new Error('Own-organisation cases require authorised sanitised data, equivalent protections, and unverified-local attestation.');
    }
    return {
      id: 'own-organisation',
      label,
      source: 'own-organisation',
      authorisedSanitised: true,
      equivalentProtections: true,
      attestationStatus: PROPOSAL_ATTESTATION_STATUS,
    };
  }
  const available = lessons === null
    ? new Set(Object.keys(COURSE_CASE_LABELS))
    : new Set(lessons.flatMap((lesson) => lesson.casePacks ?? []));
  if (selection.source !== 'course-pack' || !available.has(selection.id)) throw new Error(`Unknown course case pack: ${selection.id}`);
  const authoritativeLabel = COURSE_CASE_LABELS[selection.id];
  if (!authoritativeLabel || label !== authoritativeLabel) {
    throw new Error(`Selected case label mismatch for ${selection.id}; use the authoritative ID label.`);
  }
  return { id: selection.id, label: authoritativeLabel, source: 'course-pack' };
}

function validLessonSet(lessons) {
  return new Set(lessons.map((lesson) => lesson.id));
}

function nearlyEqual(left, right) {
  return Math.abs(left - right) <= Number.EPSILON * Math.max(1, Math.abs(left), Math.abs(right)) * 8;
}

function questionPossible(question) {
  if (question.type !== 'constructed-response') return 1;
  if (!Array.isArray(question.rubric) || question.rubric.length === 0 || question.rubric.some((criterion) => (
    typeof criterion.points !== 'number' || !Number.isFinite(criterion.points) || criterion.points <= 0
  ))) {
    throw new Error(`Constructed-response rubric points for ${question.id} must be positive finite numbers.`);
  }
  return question.rubric.reduce((total, criterion) => total + criterion.points, 0);
}

function sampledQuestionEvidence(sampled) {
  const possible = sampled.reduce((total, question) => total + questionPossible(question), 0);
  const conceptPossible = {};
  for (const question of sampled) {
    conceptPossible[question.concept] = (conceptPossible[question.concept] ?? 0) + questionPossible(question);
  }
  return { possible, conceptPossible };
}

function validateQuestionEvidence(attempt, lesson) {
  const questions = lesson?.quiz?.questions;
  // Simplified partial-authoring fixtures may not carry assessment metadata; validated course lessons always do.
  if (!Array.isArray(questions)) return null;
  const sampleSize = lesson.quiz.sampleSize;
  const ids = attempt.questionIds;
  const byId = new Map(questions.map((question) => [question.id, question]));
  if (!Number.isInteger(sampleSize) || sampleSize < 1 || !Array.isArray(ids) || ids.length !== sampleSize || new Set(ids).size !== ids.length || ids.some((id) => typeof id !== 'string' || !byId.has(id))) {
    throw new Error(`Attempt for ${lesson.id} must contain ${sampleSize} unique known question IDs.`);
  }
  const sampled = ids.map((id) => byId.get(id));
  const overall = sampledQuestionEvidence(sampled);
  const objective = sampledQuestionEvidence(sampled.filter((question) => question.type !== 'constructed-response'));
  const formative = sampledQuestionEvidence(sampled.filter((question) => question.type === 'constructed-response'));
  return {
    possible: overall.possible,
    conceptPossible: overall.conceptPossible,
    hasConstructed: formative.possible > 0,
    objectivePossible: objective.possible,
    formativePossible: formative.possible,
    objectiveConceptPossible: objective.conceptPossible,
    formativeConceptPossible: formative.conceptPossible,
  };
}

function rawAttemptRatio(attempt) {
  if (attempt.earned !== undefined || attempt.possible !== undefined) {
    const { earned, possible } = attempt;
    if (typeof earned !== 'number' || typeof possible !== 'number' || !Number.isFinite(earned) || !Number.isFinite(possible) || earned < 0 || possible <= 0 || earned > possible) {
      throw new Error('Invalid raw quiz earned/possible evidence.');
    }
    if (attempt.score !== Math.round((earned / possible) * 100)) throw new Error('Quiz score does not match its raw earned/possible ratio.');
    return { earned, possible };
  }
  const conceptScores = Object.values(attempt.conceptScores ?? {});
  if (conceptScores.length > 0 && conceptScores.every((score) => isObject(score) && typeof score.earned === 'number' && typeof score.possible === 'number')) {
    const earned = conceptScores.reduce((total, score) => total + score.earned, 0);
    const possible = conceptScores.reduce((total, score) => total + score.possible, 0);
    if (possible <= 0 || earned < 0 || earned > possible || attempt.score !== Math.round((earned / possible) * 100)) {
      throw new Error('Quiz score does not match its concept-score ratio.');
    }
    return { earned, possible };
  }
  return null;
}

function reconcileConceptEvidence(conceptScores, expected, raw, label = 'Nested concept scores') {
  const entries = Object.entries(conceptScores ?? {});
  if (entries.length === 0) return;
  const expectedIds = Object.keys(expected).sort();
  const providedIds = entries.map(([id]) => id).sort();
  if (JSON.stringify(expectedIds) !== JSON.stringify(providedIds)) {
    throw new Error(`${label} must cover exactly the sampled question concepts.`);
  }
  let earned = 0;
  let possible = 0;
  for (const [concept, score] of entries) {
    if (!isObject(score) || typeof score.earned !== 'number' || !Number.isFinite(score.earned)
      || typeof score.possible !== 'number' || !Number.isFinite(score.possible)
      || !nearlyEqual(score.possible, expected[concept])) {
      throw new Error(`${label} for ${concept} does not match its sampled questions.`);
    }
    earned += score.earned;
    possible += score.possible;
  }
  if (!nearlyEqual(earned, raw.earned) || !nearlyEqual(possible, raw.possible)) {
    throw new Error(`${label} do not reconcile to raw earned/possible totals.`);
  }
}

function validateAttemptEvidence(attempt, lesson, questionEvidence = null) {
  if (questionEvidence && (attempt.earned === undefined || attempt.possible === undefined)) {
    throw new Error('Authoritative course attempts require raw earned/possible evidence.');
  }
  const raw = rawAttemptRatio(attempt);
  const passingScore = lesson?.quiz?.passingScore;
  if (questionEvidence && raw) {
    reconcileConceptEvidence(attempt.conceptScores, questionEvidence.conceptPossible, raw);
    if (!nearlyEqual(raw.possible, questionEvidence.possible)) {
      throw new Error(`Raw possible total does not match the sampled questions for ${lesson.id}.`);
    }
  }
  if (typeof passingScore !== 'number') return;
  if (raw) {
    const expectedPassed = (raw.earned / raw.possible) * 100 >= passingScore;
    if (attempt.passed !== expectedPassed) throw new Error(`Quiz pass flag does not match the raw ratio for ${lesson.id}.`);
    return;
  }
  // Legacy partial fixtures only have a rounded score. Equality is ambiguous at the raw-ratio boundary.
  if ((attempt.passed && attempt.score < passingScore) || (!attempt.passed && attempt.score > passingScore)) {
    throw new Error(`Quiz pass flag and rounded score are inconsistent for ${lesson.id}.`);
  }
}

function normaliseConceptScores(value, label = 'conceptScores') {
  if (!isObject(value)) throw new Error(`${label} must be an object.`);
  const clean = {};
  for (const [concept, score] of Object.entries(value)) {
    if (typeof score === 'number') {
      if (!Number.isFinite(score) || score < 0 || score > 100) throw new Error(`Invalid concept score for ${concept}.`);
      clean[concept] = score;
    } else if (isObject(score)) {
      assertAllowedFields(score, new Set(['earned', 'possible', 'percent']), 'concept score');
      const { earned, possible, percent } = score;
      if (![earned, possible, percent].every((item) => typeof item === 'number' && Number.isFinite(item)) || earned < 0 || possible <= 0 || earned > possible || percent < 0 || percent > 100 || percent !== Math.round((earned / possible) * 100)) {
        throw new Error(`Invalid nested concept score for ${concept}.`);
      }
      clean[concept] = { earned, possible, percent };
    } else {
      throw new Error(`Invalid concept score for ${concept}.`);
    }
  }
  return clean;
}

function fullConceptScores(expected) {
  return Object.fromEntries(Object.entries(expected).map(([concept, possible]) => [concept, { earned: possible, possible, percent: 100 }]));
}

function normaliseObjectiveEvidence(attempt, lesson, questionEvidence, raw) {
  if (!questionEvidence) {
    if (attempt.objective !== undefined) throw new Error('Objective completion evidence requires authoritative question metadata.');
    return null;
  }
  let input = attempt.objective;
  if (input === undefined) {
    if (questionEvidence.hasConstructed) {
      if (!nearlyEqual(raw.earned, raw.possible)) {
        throw new Error('Mixed samples require explicit objective completion evidence; formative points cannot be inferred.');
      }
      const possible = questionEvidence.objectivePossible;
      input = {
        earned: possible,
        possible,
        score: possible === 0 ? 0 : 100,
        passed: possible > 0 && 100 >= lesson.quiz.passingScore,
        conceptScores: Object.keys(attempt.conceptScores ?? {}).length > 0 ? fullConceptScores(questionEvidence.objectiveConceptPossible) : {},
      };
    } else {
      input = {
        earned: raw.earned,
        possible: raw.possible,
        score: attempt.score,
        passed: attempt.passed,
        conceptScores: attempt.conceptScores ?? {},
      };
    }
  }
  if (!isObject(input)) throw new Error('Objective completion evidence must be an object.');
  assertAllowedFields(input, new Set(['earned', 'possible', 'score', 'passed', 'conceptScores']), 'objective completion');
  const { earned, possible, score, passed } = input;
  if (![earned, possible, score].every((value) => typeof value === 'number' && Number.isFinite(value))
    || earned < 0 || possible < 0 || earned > possible || score < 0 || score > 100 || typeof passed !== 'boolean') {
    throw new Error('Invalid objective earned/possible/score/pass evidence.');
  }
  if (!Number.isInteger(earned) || !Number.isInteger(possible)) {
    throw new Error('Objective earned/possible totals must be integer totals from 0/1 objective questions.');
  }
  const expectedScore = possible === 0 ? 0 : Math.round((earned / possible) * 100);
  if (score !== expectedScore) throw new Error('Objective score does not match its raw ratio.');
  const expectedPassed = possible > 0 && (earned / possible) * 100 >= lesson.quiz.passingScore;
  if (passed !== expectedPassed) throw new Error('Objective pass flag does not match the unrounded objective ratio.');
  if (!nearlyEqual(possible, questionEvidence.objectivePossible)) {
    throw new Error('Objective possible total does not match the sampled objective questions.');
  }
  const formativeEarned = raw.earned - earned;
  const formativePossible = raw.possible - possible;
  if (!nearlyEqual(formativePossible, questionEvidence.formativePossible)
    || (formativeEarned < 0 && !nearlyEqual(formativeEarned, 0))
    || (formativeEarned > formativePossible && !nearlyEqual(formativeEarned, formativePossible))) {
    throw new Error('Overall and objective totals do not leave valid formative evidence.');
  }
  const conceptScores = normaliseConceptScores(input.conceptScores ?? {}, 'objective conceptScores');
  reconcileConceptEvidence(conceptScores, questionEvidence.objectiveConceptPossible, { earned, possible }, 'Objective concept scores');
  const overallConcepts = attempt.conceptScores ?? {};
  if (Object.keys(overallConcepts).length > 0 && Object.keys(conceptScores).length > 0) {
    for (const [concept, overallScore] of Object.entries(overallConcepts)) {
      const objectiveScore = conceptScores[concept] ?? { earned: 0, possible: 0 };
      const remainingEarned = overallScore.earned - objectiveScore.earned;
      const remainingPossible = overallScore.possible - objectiveScore.possible;
      const expectedFormative = questionEvidence.formativeConceptPossible[concept] ?? 0;
      if (!nearlyEqual(remainingPossible, expectedFormative)
        || (remainingEarned < 0 && !nearlyEqual(remainingEarned, 0))
        || (remainingEarned > remainingPossible && !nearlyEqual(remainingEarned, remainingPossible))) {
        throw new Error(`Overall and objective concept scores leave invalid formative evidence for ${concept}.`);
      }
    }
  }
  return { earned, possible, score, passed, conceptScores };
}

function normaliseAttempt(attempt, lesson) {
  if (!isObject(attempt)) throw new Error('Quiz attempt must be an object.');
  assertSafeKeys(attempt);
  assertAllowedFields(attempt, new Set(['passed', 'score', 'earned', 'possible', 'completedAt', 'questionIds', 'conceptScores', 'selfAssessed', 'objective']), 'quiz attempt');
  if (typeof attempt.passed !== 'boolean' || typeof attempt.score !== 'number' || !Number.isFinite(attempt.score) || attempt.score < 0 || attempt.score > 100) {
    throw new Error('Invalid quiz attempt score or pass flag.');
  }
  const completedAt = validPastEvidenceDate(attempt.completedAt, 'Quiz attempt completedAt');
  const clean = { passed: attempt.passed, score: attempt.score, completedAt };
  if (attempt.earned !== undefined || attempt.possible !== undefined) {
    clean.earned = attempt.earned;
    clean.possible = attempt.possible;
  }
  if (attempt.selfAssessed !== undefined) {
    if (typeof attempt.selfAssessed !== 'boolean') throw new Error('selfAssessed must be a boolean.');
    clean.selfAssessed = attempt.selfAssessed;
  }
  if (attempt.questionIds !== undefined) {
    if (!Array.isArray(attempt.questionIds) || attempt.questionIds.some((id) => typeof id !== 'string')) throw new Error('Invalid questionIds.');
    clean.questionIds = [...attempt.questionIds];
  }
  if (attempt.conceptScores !== undefined) clean.conceptScores = normaliseConceptScores(attempt.conceptScores);
  const questionEvidence = validateQuestionEvidence(clean, lesson);
  validateAttemptEvidence(clean, lesson, questionEvidence);
  if (questionEvidence?.hasConstructed) {
    if (clean.selfAssessed === false) throw new Error('Constructed responses must be explicitly formative/self-assessed.');
    clean.selfAssessed = true;
  }
  if (attempt.objective !== undefined) clean.objective = attempt.objective;
  const objective = normaliseObjectiveEvidence(clean, lesson, questionEvidence, clean);
  if (objective) clean.objective = objective;
  return clean;
}

function validateEvidenceChronology(progress, lessons, nanoSpecs) {
  const completed = new Set(progress.completedLessons);
  for (const lesson of lessons) {
    const timestamp = completionTimestamp(progress, lesson.id);
    if (completed.has(lesson.id) && timestamp) {
      assertPrerequisiteChronology(timestamp, lesson, progress, `${lesson.id} completion`);
      assertArtifactChronology(timestamp, lesson, progress, `${lesson.id} completion`);
    }
    for (const attempt of progress.quizAttempts[lesson.id] ?? []) {
      for (const prerequisite of lesson.prerequisites ?? []) {
        if (!completed.has(prerequisite)) throw new Error(`Attempt chronology for ${lesson.id} requires prerequisite ${prerequisite}.`);
        assertChronology(attempt.completedAt, completionTimestamp(progress, prerequisite), `${lesson.id} attempt`, prerequisite);
      }
      assertArtifactChronology(attempt.completedAt, lesson, progress, `${lesson.id} attempt`);
      if (lesson.id === 'ST-PHD-30') {
        if (!progress.proposalReview) throw new Error('Lesson 30 attempt chronology requires proposal review evidence.');
        assertChronology(attempt.completedAt, progress.proposalReview.reviewedAt, `${lesson.id} attempt`, 'proposal review');
      }
    }
  }
  if (progress.proposalReview) {
    if (!completed.has('ST-PHD-29')) throw new Error('Proposal review chronology requires completed Lesson 29 and its prerequisites.');
    assertChronology(progress.proposalReview.reviewedAt, completionTimestamp(progress, 'ST-PHD-29'), 'Proposal review', 'ST-PHD-29');
  }
  for (const [projectId, evidence] of Object.entries(progress.nanoProjects)) {
    const anchor = nanoSpecs.get(projectId)?.anchorLesson;
    if (!anchor) continue;
    if (!completed.has(anchor)) throw new Error(`Nano-project ${projectId} chronology requires anchor lesson ${anchor}.`);
    assertChronology(evidence.completedAt, completionTimestamp(progress, anchor), `Nano-project ${projectId}`, anchor);
  }
  if (progress.capstoneResult) {
    if (!completed.has('ST-PHD-29')) throw new Error('Capstone review chronology requires completed Lesson 29 and its prerequisites.');
    assertChronology(progress.capstoneResult.reviewedAt, completionTimestamp(progress, 'ST-PHD-29'), 'Capstone review', 'ST-PHD-29');
    assertChronology(progress.capstoneResult.reviewedAt, progress.proposalReview?.reviewedAt, 'Capstone review', 'proposal review');
  }
}

export function normaliseProgress(input, lessons, { requirePassingAttempts = false, capstone = null, nanoProjects: nanoProjectSpecs = null } = {}) {
  if (!isObject(input)) throw new Error('Progress must be an object.');
  assertSafeKeys(input);
  const allowed = new Set(['version', 'completedLessons', 'quizAttempts', 'completionEvidence', 'notes', 'currentLessonId', 'selectedCase', 'reviewQueue', 'reviewSchedule', 'milestoneEvidence', 'nanoProjects', 'proposalReview', 'capstoneResult', 'theme', 'lastVisited']);
  assertAllowedFields(input, allowed, 'progress');
  if (input.version !== 1) throw new Error('Unsupported progress version.');
  const lessonIds = validLessonSet(lessons);
  const nanoSpecs = normaliseNanoProjectSpecs(nanoProjectSpecs);
  const progress = createProgress();

  if (!Array.isArray(input.completedLessons)) throw new Error('completedLessons must be an array.');
  progress.completedLessons = [...new Set(input.completedLessons)];
  for (const id of progress.completedLessons) {
    if (typeof id !== 'string' || (!lessonIds.has(id) && !MILESTONE_IDS.has(id))) throw new Error(`Unknown lesson in completedLessons: ${id}`);
  }

  if (!isObject(input.quizAttempts)) throw new Error('quizAttempts must be an object.');
  for (const [lessonId, attempts] of Object.entries(input.quizAttempts)) {
    if (!lessonIds.has(lessonId)) throw new Error(`Unknown lesson in quizAttempts: ${lessonId}`);
    if (!Array.isArray(attempts) || attempts.length > MAX_ATTEMPTS) throw new Error(`Invalid attempt history for ${lessonId}`);
    const lesson = lessons.find((item) => item.id === lessonId);
    progress.quizAttempts[lessonId] = attempts.map((attempt) => normaliseAttempt(attempt, lesson));
  }

  if (input.completionEvidence !== undefined) {
    if (!isObject(input.completionEvidence)) throw new Error('completionEvidence must be an object.');
    for (const [lessonId, attempt] of Object.entries(input.completionEvidence)) {
      if (!lessonIds.has(lessonId) || lessonId === 'ST-PHD-30') throw new Error(`Unknown ordinary lesson in completionEvidence: ${lessonId}`);
      const evidence = normaliseAttempt(attempt, lessons.find((lesson) => lesson.id === lessonId));
      if (!completionPassed(evidence)) throw new Error(`Completion evidence for ${lessonId} must pass the objective ratio; formative self-assessment is excluded.`);
      progress.completionEvidence[lessonId] = evidence;
    }
  }
  for (const [lessonId, attempts] of Object.entries(progress.quizAttempts)) {
    if (lessonId === 'ST-PHD-30') continue;
    if (completionPassed(progress.completionEvidence[lessonId])) continue;
    const candidates = attempts
      .map((attempt, index) => ({ attempt, index }))
      .filter(({ attempt }) => completionPassed(attempt));
    candidates.sort((left, right) => Date.parse(left.attempt.completedAt) - Date.parse(right.attempt.completedAt) || left.index - right.index);
    const latest = candidates.at(-1);
    if (latest) progress.completionEvidence[lessonId] = JSON.parse(JSON.stringify(latest.attempt));
  }

  if (!isObject(input.notes)) throw new Error('notes must be an object.');
  for (const [lessonId, note] of Object.entries(input.notes)) {
    if (!lessonIds.has(lessonId)) throw new Error(`Unknown lesson in notes: ${lessonId}`);
    if (typeof note !== 'string' || note.length > MAX_NOTE_LENGTH) throw new Error(`Invalid note for ${lessonId}`);
    progress.notes[lessonId] = note;
  }

  if (input.currentLessonId !== null && input.currentLessonId !== undefined) {
    if (typeof input.currentLessonId !== 'string' || !lessonIds.has(input.currentLessonId)) throw new Error('Unknown currentLessonId.');
    progress.currentLessonId = input.currentLessonId;
  }
  if (input.selectedCase !== undefined && input.selectedCase !== null) {
    progress.selectedCase = normaliseCaseSelection(input.selectedCase, lessons);
  }
  if (input.proposalReview !== undefined && input.proposalReview !== null) {
    progress.proposalReview = normaliseProposalReview(input.proposalReview);
  }
  const proposalRequired = progress.completedLessons.includes('ST-PHD-30')
    || progress.currentLessonId === 'ST-PHD-30'
    || (progress.quizAttempts['ST-PHD-30']?.length ?? 0) > 0
    || (input.capstoneResult !== undefined && input.capstoneResult !== null);
  if (proposalRequired && !progress.proposalReview) {
    throw new Error('Approved or revised proposal review evidence is required for Lesson 30 and capstone recording.');
  }

  if (input.nanoProjects !== undefined) {
    if (!isObject(input.nanoProjects)) throw new Error('nanoProjects must be an object.');
    for (const [projectId, evidence] of Object.entries(input.nanoProjects)) {
      const spec = nanoSpecs.get(projectId);
      if (!spec) {
        const message = NANO_PROJECT_IDS.includes(projectId)
          ? `Authoritative nano-project specifications are required for ${projectId}.`
          : `Unknown nano-project ID: ${projectId}`;
        throw new Error(message);
      }
      progress.nanoProjects[projectId] = normaliseNanoProjectEvidence(evidence, spec);
    }
  }

  if (!Array.isArray(input.reviewQueue) || input.reviewQueue.length > 500 || input.reviewQueue.some((id) => typeof id !== 'string' || !id.startsWith('ST-'))) {
    throw new Error('Invalid reviewQueue.');
  }
  progress.reviewQueue = [...new Set(input.reviewQueue)];
  progress.reviewSchedule = normaliseReviewSchedule(input.reviewSchedule ?? {});
  for (const [questionId, schedule] of Object.entries(progress.reviewSchedule)) {
    validPastEvidenceDate(schedule.lastReviewed, `Review ${questionId} lastReviewed`);
    validEvidenceDate(schedule.dueAt, `Review ${questionId} dueAt`);
    if (Date.parse(schedule.dueAt) < Date.parse(schedule.lastReviewed)) throw new Error(`Review ${questionId} dueAt chronology is before lastReviewed.`);
  }
  const hasAuthoritativeQuestions = lessons.some((lesson) => Array.isArray(lesson.quiz?.questions));
  if (hasAuthoritativeQuestions) {
    const questionLessons = new Map(lessons.flatMap((lesson) => (lesson.quiz?.questions ?? []).map((question) => [question.id, lesson])));
    for (const questionId of [...progress.reviewQueue, ...Object.keys(progress.reviewSchedule)]) {
      if (!questionLessons.has(questionId)) throw new Error(`Unknown review question ID: ${questionId}`);
    }
    const accessible = (questionId) => {
      const lesson = questionLessons.get(questionId);
      return lesson && canAccessLesson(lesson.id, lessons, progress);
    };
    progress.reviewQueue = progress.reviewQueue.filter(accessible);
    for (const questionId of Object.keys(progress.reviewSchedule)) {
      if (!accessible(questionId)) delete progress.reviewSchedule[questionId];
    }
  }
  if (input.theme !== undefined && input.theme !== 'light' && input.theme !== 'dark') throw new Error('Invalid theme.');
  if (input.theme) progress.theme = input.theme;
  if (input.lastVisited !== null && input.lastVisited !== undefined) {
    progress.lastVisited = validPastEvidenceDate(input.lastVisited, 'lastVisited');
  }
  if (input.milestoneEvidence !== undefined && input.milestoneEvidence !== null) {
    const evidence = input.milestoneEvidence;
    if (!isObject(evidence)) throw new Error('Invalid milestone evidence.');
    assertSafeKeys(evidence);
    assertAllowedFields(evidence, new Set(['completedAt', 'requirements']), 'milestone evidence');
    if (!Array.isArray(evidence.requirements) || evidence.requirements.length !== NANO_REQUIREMENTS.length || evidence.requirements.some((item, index) => item !== NANO_REQUIREMENTS[index])) {
      throw new Error('Invalid milestone evidence requirements.');
    }
    progress.milestoneEvidence = {
      completedAt: validPastEvidenceDate(evidence.completedAt, 'Milestone completedAt'),
      requirements: [...evidence.requirements],
    };
  }
  const phdNano = progress.nanoProjects.PhD;
  const hasPhdMilestone = progress.completedLessons.includes('ST-NANO') || progress.milestoneEvidence !== null;
  if (hasPhdMilestone && (!phdNano || !progress.milestoneEvidence)) {
    throw new Error('Milestone evidence requires consistent PhD nano-project artifacts and confirmations.');
  }
  if (phdNano && (!progress.completedLessons.includes('ST-NANO') || !progress.milestoneEvidence)) {
    throw new Error('PhD nano-project evidence requires the ST-NANO milestone.');
  }
  if (phdNano && progress.milestoneEvidence && phdNano.completedAt !== progress.milestoneEvidence.completedAt) {
    throw new Error('Milestone completedAt must match the PhD nano-project evidence.');
  }
  if (input.capstoneResult !== undefined && input.capstoneResult !== null) {
    progress.capstoneResult = normaliseCapstoneResult(input.capstoneResult, capstone, progress.selectedCase);
  }
  if (progress.completedLessons.includes('ST-PHD-30')) {
    throw new Error('ST-PHD-30 is not completed locally; independent capstone review is external and unverified.');
  }
  if (requirePassingAttempts) {
    for (const id of progress.completedLessons) {
      if (id === 'ST-NANO') {
        if (!progress.milestoneEvidence || !progress.nanoProjects.PhD) throw new Error('Milestone evidence and PhD nano-project artifacts are required for ST-NANO.');
      } else if (id === 'ST-PHD-30') {
        throw new Error('ST-PHD-30 cannot be locally completed; independent capstone review is external and unverified.');
      } else if (!completionPassed(progress.completionEvidence[id])) {
        throw new Error(`Passing objective attempt evidence is required for ${id}; formative self-assessment is excluded from completion.`);
      }
    }
    const completed = new Set(progress.completedLessons);
    for (const lesson of lessons) {
      if (!completed.has(lesson.id)) continue;
      for (const prerequisite of lesson.prerequisites ?? []) {
        if (!completed.has(prerequisite)) {
          throw new Error(`Prerequisite closure is required for ${lesson.id}: missing ${prerequisite}.`);
        }
      }
      for (const projectId of lesson.artifactPrerequisites ?? []) {
        if (!progress.nanoProjects[projectId]) {
          throw new Error(`Prerequisite closure is required for ${lesson.id}: missing ${projectId} nano-project evidence.`);
        }
      }
    }
    for (const projectId of Object.keys(progress.nanoProjects)) {
      const anchor = nanoSpecs.get(projectId)?.anchorLesson;
      if (anchor && !completed.has(anchor)) {
        throw new Error(`Prerequisite closure is required for nano-project ${projectId}: missing ${anchor}.`);
      }
    }
    if (completed.has('ST-NANO') && !completed.has('ST-PHD-28')) {
      throw new Error('Prerequisite closure is required for ST-NANO: missing ST-PHD-28.');
    }
  }
  validateEvidenceChronology(progress, lessons, nanoSpecs);
  return progress;
}

export function computeProgress(progress, lessons) {
  const lessonIds = validLessonSet(lessons);
  const completed = new Set(progress.completedLessons.filter((id) => lessonIds.has(id)));
  const total = lessons.length;
  return {
    completed: completed.size,
    total,
    percent: total === 0 ? 0 : Math.round((completed.size / total) * 100),
  };
}

export function canAccessLesson(lessonId, lessons, completedIds, progressOrProposal = null) {
  const lesson = lessons.find((item) => item.id === lessonId);
  if (!lesson) return false;
  if (lesson.number === 1) return true;
  const progress = isObject(completedIds) ? completedIds : null;
  const completed = new Set(progress ? progress.completedLessons ?? [] : completedIds);
  if (!(lesson.prerequisites ?? []).every((prerequisite) => completed.has(prerequisite))) return false;
  const artifactPrerequisites = lesson.artifactPrerequisites ?? [];
  if (artifactPrerequisites.length > 0) {
    if (!progress) return false;
    if (artifactPrerequisites.some((projectId) => !progress.nanoProjects?.[projectId])) return false;
  }
  if (lessonId !== 'ST-PHD-30') return true;
  if (!progress) return false;
  if (!hasValidProposalReview(progress.proposalReview)) return false;
  try {
    assertChronology(progress.proposalReview.reviewedAt, completionTimestamp(progress, 'ST-PHD-29'), 'Proposal review', 'ST-PHD-29');
    return true;
  } catch {
    return false;
  }
}

export function recordCaseSelection(progress, selection, lessons) {
  const clean = normaliseCaseSelection(selection, lessons);
  if (progress.capstoneResult && progress.capstoneResult.caseId !== clean.id) {
    throw new Error('Selected case cannot change after capstone local evidence is recorded against the previous case.');
  }
  const next = JSON.parse(JSON.stringify(progress));
  next.selectedCase = clean;
  return next;
}

export function recordProposalReview(progress, review, lessons) {
  if (!Array.isArray(lessons) || lessons.length === 0) {
    throw new Error('Authoritative lesson context is required before recording a proposal review.');
  }
  if (progress.capstoneResult) {
    throw new Error('Proposal review is locked once capstone local evidence has been recorded.');
  }
  if (!progress.completedLessons.includes('ST-PHD-29')) {
    throw new Error('Lesson 29 must be completed before recording its proposal review.');
  }
  if (!canAccessLesson('ST-PHD-29', lessons, progress)) {
    throw new Error('Lesson 29 is locked until its prerequisites are complete.');
  }
  const clean = normaliseProposalReview(review);
  assertChronology(clean.reviewedAt, completionTimestamp(progress, 'ST-PHD-29'), 'Proposal review', 'ST-PHD-29');
  const next = JSON.parse(JSON.stringify(progress));
  next.proposalReview = clean;
  next.lastVisited = clean.reviewedAt;
  return next;
}

export function recordNanoProject(progress, projectId, evidence, spec) {
  if (!spec || spec.id !== projectId) throw new Error('A matching authoritative nano-project spec and artifact evidence are required.');
  normaliseNanoProjectSpec(spec);
  if (!progress.completedLessons.includes(spec.anchorLesson)) {
    throw new Error(`Prerequisite ${spec.anchorLesson} is required before recording nano-project ${projectId}.`);
  }
  const clean = normaliseNanoProjectEvidence(evidence, spec);
  assertChronology(clean.completedAt, completionTimestamp(progress, spec.anchorLesson), `Nano-project ${projectId}`, spec.anchorLesson);
  const existing = progress.nanoProjects?.[projectId];
  if (existing) {
    if (JSON.stringify(normaliseNanoProjectEvidence(existing, spec)) !== JSON.stringify(clean)) {
      throw new Error(`Nano-project ${projectId} evidence is already recorded and cannot be overwritten.`);
    }
    return JSON.parse(JSON.stringify(progress));
  }
  const next = JSON.parse(JSON.stringify(progress));
  next.nanoProjects ??= {};
  next.nanoProjects[projectId] = clean;
  if (projectId === 'PhD') {
    if (!next.completedLessons.includes('ST-NANO')) next.completedLessons.push('ST-NANO');
    next.milestoneEvidence = { completedAt: clean.completedAt, requirements: [...NANO_REQUIREMENTS] };
  }
  next.lastVisited = clean.completedAt;
  return next;
}

export function recordQuizAttempt(progress, lessonId, attempt, lesson) {
  if (typeof lessonId !== 'string' || lessonId.length === 0) throw new Error('A lesson ID is required.');
  if (!lesson || lesson.id !== lessonId) throw new Error('A matching lesson is required to validate a quiz attempt.');
  for (const prerequisite of lesson.prerequisites ?? []) {
    if (!progress.completedLessons.includes(prerequisite)) throw new Error(`Prerequisite ${prerequisite} is required before recording ${lessonId}.`);
  }
  if (lessonId === 'ST-PHD-30' && !hasValidProposalReview(progress.proposalReview)) {
    throw new Error('Approved or revised proposal review evidence is required before ordinary Lesson 30 recording.');
  }
  const completedAt = attempt.completedAt ?? new Date().toISOString();
  const clean = normaliseAttempt({ ...attempt, completedAt }, lesson);
  assertPrerequisiteChronology(clean.completedAt, lesson, progress, `${lessonId} attempt`);
  assertArtifactChronology(clean.completedAt, lesson, progress, `${lessonId} attempt`);
  if (lessonId === 'ST-PHD-30') {
    assertChronology(clean.completedAt, progress.proposalReview.reviewedAt, `${lessonId} attempt`, 'proposal review');
  }
  const next = JSON.parse(JSON.stringify(progress));
  if (completionPassed(clean) && lessonId !== 'ST-PHD-30' && !next.completedLessons.includes(lessonId)) {
    next.completedLessons.push(lessonId);
    next.completionEvidence ??= {};
    next.completionEvidence[lessonId] = JSON.parse(JSON.stringify(clean));
  } else if (completionPassed(clean) && lessonId !== 'ST-PHD-30' && !completionPassed(next.completionEvidence?.[lessonId])) {
    next.completionEvidence ??= {};
    next.completionEvidence[lessonId] = JSON.parse(JSON.stringify(clean));
  }
  const history = next.quizAttempts[lessonId] ?? [];
  history.push(clean);
  next.quizAttempts[lessonId] = history.slice(-MAX_ATTEMPTS);
  next.currentLessonId = lessonId;
  next.lastVisited = completedAt;
  return next;
}

export function recordCapstoneResult(progress, capstone, scores, options = {}) {
  if (!hasValidProposalReview(progress.proposalReview)) throw new Error('Approved or revised proposal review evidence is required before capstone recording.');
  if (!progress.completedLessons.includes('ST-PHD-29')) throw new Error('Prerequisite ST-PHD-29 is required before capstone recording.');
  const { reviewer, reviewedAt = new Date().toISOString(), criticalIssue = false } = options;
  validPastEvidenceDate(reviewedAt, 'Capstone review date');
  assertChronology(reviewedAt, completionTimestamp(progress, 'ST-PHD-29'), 'Capstone review', 'ST-PHD-29');
  assertChronology(reviewedAt, progress.proposalReview.reviewedAt, 'Capstone review', 'proposal review');
  const evaluation = evaluateCapstone(capstone, scores, { criticalIssue });
  if (!evaluation.passed) throw new Error('Capstone did not meet the rubric pass rule; revision is required.');
  const selectedCase = normaliseCaseSelection(progress.selectedCase);
  const candidate = {
    reviewer,
    reviewedAt,
    total: evaluation.total,
    riskScore: evaluation.riskScore,
    passed: true,
    localAttestation: options.localAttestation,
    attestationStatus: options.attestationStatus,
    independentVerification: options.independentVerification,
    noZero: evaluation.noZero,
    criticalIssue,
    scores: { ...scores },
    caseId: selectedCase.id,
    dossierArtifacts: options.dossierArtifacts,
    defenceArtifact: options.defenceArtifact,
    defenceDurationMinutes: options.defenceDurationMinutes,
    reviewerFeedback: options.reviewerFeedback,
    revisionLog: options.revisionLog,
  };
  const clean = normaliseCapstoneResult(candidate, capstone, selectedCase);
  const next = JSON.parse(JSON.stringify(progress));
  next.capstoneResult = clean;
  next.lastVisited = reviewedAt;
  return next;
}

export function exportProgress(progress, lessons, exportedAt = new Date().toISOString(), capstone = null, nanoProjects = null) {
  validPastEvidenceDate(exportedAt, 'Progress exportedAt');
  const clean = normaliseProgress(progress, lessons, { requirePassingAttempts: true, capstone, nanoProjects });
  const latest = latestCompletionTimestamp(clean, lessons);
  if (latest !== null && parseEvidenceDate(exportedAt, 'Progress exportedAt') < latest) {
    throw new Error('Progress export chronology cannot predate contained completion evidence.');
  }
  return JSON.stringify({
    format: PROGRESS_FORMAT,
    version: 1,
    courseId: COURSE_ID,
    exportedAt,
    progress: clean,
  }, null, 2);
}

export function importProgress(text, lessons, capstone = null, nanoProjects = null) {
  let wrapper;
  try {
    wrapper = JSON.parse(text);
  } catch {
    throw new Error('Progress import is not valid JSON.');
  }
  if (!isObject(wrapper) || wrapper.format !== PROGRESS_FORMAT) throw new Error('Unsupported progress import format.');
  if (wrapper.version !== 1 || wrapper.courseId !== COURSE_ID) throw new Error('Progress import course or version mismatch.');
  if (wrapper.exportedAt !== undefined) validPastEvidenceDate(wrapper.exportedAt, 'Progress imported exportedAt');
  assertSafeKeys(wrapper);
  assertAllowedFields(wrapper, new Set(['format', 'version', 'courseId', 'exportedAt', 'progress']), 'import');
  const clean = normaliseProgress(wrapper.progress, lessons, { requirePassingAttempts: true, capstone, nanoProjects });
  if (wrapper.exportedAt !== undefined) {
    const latest = latestCompletionTimestamp(clean, lessons);
    if (latest !== null && parseEvidenceDate(wrapper.exportedAt, 'Progress imported exportedAt') < latest) {
      throw new Error('Imported export chronology cannot predate contained completion evidence.');
    }
  }
  return clean;
}

export function loadProgressResult(storage, lessons, capstone = null, nanoProjects = null) {
  let raw;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch (error) {
    return { progress: createProgress(), error: new Error(`Stored progress could not be read: ${error.message}`), backupError: error };
  }
  if (!raw) return { progress: createProgress(), error: null };
  try {
    return { progress: normaliseProgress(JSON.parse(raw), lessons, { requirePassingAttempts: true, capstone, nanoProjects }), error: null };
  } catch (error) {
    let backupError = null;
    try {
      storage.setItem(`${STORAGE_KEY}:invalid-backup`, raw);
    } catch (caught) {
      backupError = caught;
    }
    return { progress: createProgress(), error, backupError };
  }
}

export function loadProgress(storage, lessons, capstone = null, nanoProjects = null) {
  return loadProgressResult(storage, lessons, capstone, nanoProjects).progress;
}

export function saveProgress(storage, progress) {
  storage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

export function addReviewItems(queue, details, limit = 500) {
  if (!Number.isInteger(limit) || limit < 1) throw new Error('Review queue limit must be positive.');
  const missed = details.filter((detail) => !detail.correct && typeof detail.questionId === 'string').map((detail) => detail.questionId);
  return [...new Set([...queue, ...missed])].slice(-limit);
}

export function clearReviewItem(queue, questionId, correct) {
  return correct ? queue.filter((id) => id !== questionId) : [...queue];
}
