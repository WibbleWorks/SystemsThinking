import { validPastEvidenceDate } from './evidence-dates.js';
import { validMeaningfulText } from './evidence-text.js';

const DOSSIER_IDS = Object.freeze(['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12']);
const RESULT_FIELDS = new Set([
  'reviewer', 'reviewedAt', 'total', 'riskScore', 'passed', 'localAttestation',
  'attestationStatus', 'independentVerification', 'noZero', 'criticalIssue', 'scores',
  'caseId', 'dossierArtifacts', 'defenceArtifact', 'defenceDurationMinutes',
  'reviewerFeedback', 'revisionLog',
]);

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validText(value, label, { minimum = 20, maximum = 20000 } = {}) {
  return validMeaningfulText(value, label, { minimum, maximum });
}

function validPlainText(value, label, { minimum = 1, maximum = 80 } = {}) {
  if (typeof value !== 'string' || value.trim().length < minimum || value.length > maximum) {
    throw new Error(`${label} must contain text between ${minimum} and ${maximum} characters.`);
  }
  return value;
}

function assertAuthoritativeRubric(capstone) {
  const criteria = capstone?.rubric?.criteria;
  const passRule = capstone?.rubric?.passRule;
  if (!Array.isArray(criteria)
    || criteria.length !== 6
    || criteria.some((criterion, index) => criterion?.id !== `C${index + 1}`)) {
    throw new Error('Authoritative capstone criteria C1–C6 are required.');
  }
  if (!isObject(passRule)
    || passRule.minimumTotal !== 18
    || passRule.maximumTotal !== 24
    || passRule.noZero !== true
    || passRule.riskCriterion !== 'C6'
    || passRule.minimumRiskScore !== 2
    || passRule.criticalRevisionRequired !== true) {
    throw new Error('Authoritative capstone pass rule (18/24, no zero, C6 at least 2, critical revision) is required.');
  }
}

export function evaluateCapstone(capstone, scores, { criticalIssue = false } = {}) {
  if (typeof criticalIssue !== 'boolean') throw new Error('criticalIssue must be a real boolean.');
  if (capstone !== null && capstone !== undefined) assertAuthoritativeRubric(capstone);
  if (!isObject(scores)) throw new Error('Capstone criterion scores must be an object.');
  const criteria = capstone?.rubric?.criteria ?? ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'].map((id) => ({ id }));
  const expected = new Set(criteria.map((criterion) => criterion.id));
  const provided = new Set(Object.keys(scores));
  for (const id of expected) {
    if (!provided.has(id)) throw new Error(`Missing capstone criterion: ${id}`);
  }
  for (const id of provided) {
    if (!expected.has(id)) throw new Error(`Unknown capstone criterion: ${id}`);
  }
  let total = 0;
  let noZero = true;
  for (const criterion of criteria) {
    const score = scores[criterion.id];
    if (!Number.isInteger(score)) throw new Error(`Capstone score for ${criterion.id} must be an integer.`);
    if (score < 0 || score > 4) throw new Error(`Capstone score for ${criterion.id} must be in the 0–4 range.`);
    total += score;
    if (score === 0) noZero = false;
  }
  const passRule = capstone?.rubric?.passRule ?? {
    minimumTotal: 18,
    maximumTotal: 24,
    minimumRiskScore: 2,
    riskCriterion: 'C6',
  };
  const riskScore = scores[passRule.riskCriterion];
  const riskMinimumMet = riskScore >= passRule.minimumRiskScore;
  const totalMet = total >= passRule.minimumTotal && total <= passRule.maximumTotal;
  const criticalRevisionRequired = criticalIssue;
  const passed = totalMet && noZero && riskMinimumMet && !criticalRevisionRequired;
  const reasons = [];
  if (!totalMet) reasons.push(`Total ${total} does not meet ${passRule.minimumTotal}/${passRule.maximumTotal}.`);
  if (!noZero) reasons.push('At least one criterion is missing or scored zero.');
  if (!riskMinimumMet) reasons.push(`${passRule.riskCriterion} is below ${passRule.minimumRiskScore}/4.`);
  if (criticalRevisionRequired) reasons.push('A critical safety, legal, or privacy issue requires revision.');
  return {
    total,
    maximumTotal: passRule.maximumTotal,
    noZero,
    riskScore,
    riskMinimumMet,
    criticalRevisionRequired,
    revisionRequired: !passed,
    passed,
    reasons,
  };
}

export function normaliseCapstoneResult(result, capstone = null, selectedCase = null) {
  if (!isObject(result)) throw new Error('Capstone result evidence must be an object.');
  for (const key of Object.keys(result)) {
    if (!RESULT_FIELDS.has(key)) throw new Error(`Unsafe or unknown capstone result field: ${key}`);
  }
  if (!isObject(selectedCase) || typeof selectedCase.id !== 'string' || !selectedCase.id) {
    throw new Error('A valid selected case is required for capstone completion.');
  }
  if (result.caseId !== selectedCase.id) throw new Error('Capstone caseId must match the valid selected case.');
  if (result.localAttestation !== true || result.attestationStatus !== 'unverified-local' || result.independentVerification !== 'external-required') {
    throw new Error('Capstone local attestation must be explicitly unverified; independent verification remains external.');
  }
  if (typeof result.criticalIssue !== 'boolean') throw new Error('criticalIssue must be a real boolean.');
  if (typeof result.passed !== 'boolean' || typeof result.noZero !== 'boolean') throw new Error('Invalid capstone pass evidence.');

  const authoritativeDossierIds = capstone?.dossierRequirements?.map((requirement) => requirement.id) ?? DOSSIER_IDS;
  if (authoritativeDossierIds.length !== DOSSIER_IDS.length || DOSSIER_IDS.some((id, index) => authoritativeDossierIds[index] !== id)) {
    throw new Error('Authoritative capstone dossier requirements must contain D1–D12 in order.');
  }
  if (!isObject(result.dossierArtifacts)) throw new Error('D1–D12 dossier artifacts or references are required.');
  const dossierArtifacts = {};
  for (const key of Object.keys(result.dossierArtifacts)) {
    if (!DOSSIER_IDS.includes(key)) throw new Error(`Unknown capstone dossier artifact: ${key}`);
  }
  for (const id of DOSSIER_IDS) {
    dossierArtifacts[id] = validText(result.dossierArtifacts[id], `Capstone ${id} dossier artifact/reference`);
  }

  const defenceDurationMinutes = result.defenceDurationMinutes;
  if (typeof defenceDurationMinutes !== 'number' || !Number.isFinite(defenceDurationMinutes) || defenceDurationMinutes < 10 || defenceDurationMinutes > 600) {
    throw new Error('Capstone defence must document at least 10 minutes or an equivalent duration.');
  }
  const evaluation = evaluateCapstone(capstone, result.scores, { criticalIssue: result.criticalIssue });
  if (!Number.isInteger(result.total) || !Number.isInteger(result.riskScore)
    || result.total !== evaluation.total || result.riskScore !== evaluation.riskScore
    || result.noZero !== evaluation.noZero || result.passed !== evaluation.passed) {
    throw new Error('Capstone aggregate evidence does not match its scores and pass rule.');
  }

  return {
    reviewer: validPlainText(result.reviewer, 'Capstone reviewer metadata', { minimum: 1, maximum: 80 }),
    reviewedAt: validPastEvidenceDate(result.reviewedAt, 'Capstone reviewedAt'),
    total: result.total,
    riskScore: result.riskScore,
    passed: result.passed,
    localAttestation: true,
    attestationStatus: 'unverified-local',
    independentVerification: 'external-required',
    noZero: result.noZero,
    criticalIssue: result.criticalIssue,
    scores: { ...result.scores },
    caseId: selectedCase.id,
    dossierArtifacts,
    defenceArtifact: validText(result.defenceArtifact, 'Capstone defence artifact/recording reference'),
    defenceDurationMinutes,
    reviewerFeedback: validText(result.reviewerFeedback, 'Capstone reviewer feedback'),
    revisionLog: validText(result.revisionLog, 'Capstone revision log'),
  };
}

export function capstoneResultPasses(result, capstone = null, selectedCase = null) {
  try {
    return normaliseCapstoneResult(result, capstone, selectedCase).passed;
  } catch {
    return false;
  }
}
