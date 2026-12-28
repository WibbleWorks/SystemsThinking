import { escapeHtml } from './course.js';
import { evaluateCapstone } from './capstone-shared.js';

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export const LAB_CONFIGS = {};
function register(type, config = {}) { LAB_CONFIGS[type] = config; }

const text = (name, label, defaultValue = '', required = false) => ({ name, label, type: 'text', default: defaultValue, required });
const select = (name, label, options, defaultValue = '') => ({ name, label, type: 'select', options, default: defaultValue });
const check = (name, label, defaultValue = false) => ({ name, label, type: 'checkbox', default: defaultValue });
const group = (name, label, options, defaults = []) => ({ name, label, type: 'checkgroup', options, default: defaults });
const result = (text, warning = false) => ({ text, warning });

const PLACEHOLDER_WORDS = new Set([
  'test', 'tests', 'fixture', 'sample', 'dummy', 'placeholder', 'lorem', 'ipsum',
  'todo', 'tbd', 'tbc', 'na', 'none', 'asdf', 'qwerty', 'xxx', 'xxxx', 'foo',
  'bar', 'temp', 'temporary', 'unknown', 'empty', 'blank', 'invalid', 'done',
  'yes', 'no', 'someone', 'anyone', 'unassigned',
]);

function substantiveText(value, { minLength = 20, minWords = 3 } = {}) {
  const textValue = (Array.isArray(value) ? value.join(' ') : String(value ?? '')).trim();
  if (!textValue || textValue.length < minLength) return false;
  if (/^(?:tbd|tbc|none|n\/a|na|unknown|done|yes|no|x+|y+|todo|test|placeholder|owner|someone|anyone|unassigned)$/i.test(textValue)) return false;
  const words = textValue.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  if (words.length < minWords) return false;
  const substantiveWords = words.filter((word) => word.length > 1 && !PLACEHOLDER_WORDS.has(word));
  const requiredSubstantive = Math.max(1, Math.min(2, minWords));
  const uniqueSubstantive = new Set(substantiveWords);
  if (uniqueSubstantive.size < requiredSubstantive) return false;
  if (words.length >= 4 && new Set(words).size <= 2) return false;
  const requiredDiversity = Math.min(6, Math.max(requiredSubstantive, Math.ceil(words.length / 2)));
  if (uniqueSubstantive.size < requiredDiversity) return false;
  if (substantiveWords.length >= 6) {
    const counts = new Map();
    for (const word of substantiveWords) counts.set(word, (counts.get(word) ?? 0) + 1);
    if (Math.max(...counts.values()) > substantiveWords.length * 0.5) return false;
  }
  if (new Set(textValue.toLowerCase().replace(/[^a-z0-9]/g, '')).size < 3) return false;
  return true;
}

function decisionsOf(data) {
  return Array.isArray(data.decisions) ? data.decisions : [];
}

function calculationsOf(data) {
  return Array.isArray(data.calculations) ? data.calculations : [];
}

function fieldsOf(data) {
  return Array.isArray(data.fields) ? data.fields : [];
}

function genericFields(data) {
  const decisions = decisionsOf(data);
  const calculations = calculationsOf(data);
  const fields = fieldsOf(data);
  const resultFields = [];
  for (const decision of decisions) {
    const options = Array.isArray(decision.options) ? decision.options : [];
    resultFields.push(select(decision.id, decision.prompt, [{ value: '', label: 'Select an answer' }, ...options.map((option) => ({ value: option, label: option }))], ''));
  }
  for (const calculation of calculations) {
    resultFields.push({ name: calculation.id, label: calculation.label, type: 'number', default: '', min: calculation.answer < 0 ? undefined : 0, step: 'any', unit: calculation.unit });
  }
  for (const field of fields) {
    resultFields.push({ name: field.id, label: field.label, type: 'textarea', default: '', required: true });
  }
  return resultFields;
}

function evaluateGeneric(data, values) {
  const decisions = decisionsOf(data);
  const calculations = calculationsOf(data);
  const fields = fieldsOf(data);
  const issues = [];
  const notes = [];
  for (const decision of decisions) {
    const selected = values[decision.id];
    if (selected === undefined || selected === null || selected === '') {
      issues.push(`${decision.id}: decision missing`);
    } else if (String(selected) !== String(decision.expected)) {
      issues.push(`${decision.id}: ${decision.feedback ?? 'selection does not match the case evidence'}`);
    } else {
      notes.push(`${decision.id}: ${decision.explanation ?? 'selected decision matches the case evidence'}`);
    }
  }
  for (const calculation of calculations) {
    const value = values[calculation.id];
    if (value === null || value === undefined || !Number.isFinite(Number(value))) {
      issues.push(`${calculation.id}: explicit numeric evidence is required`);
      continue;
    }
    const tolerance = Number(calculation.tolerance ?? 0);
    if (Math.abs(Number(value) - Number(calculation.answer)) > tolerance + 1e-9) {
      issues.push(`${calculation.id}: value does not reconcile to the case arithmetic`);
    } else {
      notes.push(`${calculation.id}: ${Number(value)}${calculation.unit ? ` ${calculation.unit}` : ''} reconciles to the case arithmetic`);
    }
  }
  for (const field of fields) {
    const value = values[field.id];
    if (!substantiveText(value, { minLength: field.minLength ?? 20, minWords: field.minWords ?? 3 })) {
      issues.push(`${field.id}: substantive artifact detail is required`);
    } else {
      notes.push(`${field.id}: substantive artifact recorded`);
    }
  }
  if (decisions.length === 0 && calculations.length === 0 && fields.length === 0) issues.push('lab definition has no observable artifact checks');
  const summary = `Artifact: ${data.artifact ?? 'case artifact'}. ${notes.length > 0 ? `Checked: ${notes.join('; ')}.` : ''} Issues: ${issues.join('; ') || 'none'}.`;
  return result(summary, issues.length > 0);
}

function validTokenCount(value) {
  return typeof value === 'number' && Number.isFinite(value) && Number.isInteger(value) && value >= 0;
}

function numericResult(data, values) {
  return evaluateGeneric(data, values);
}

// Every lesson has a named artifact lab. They share a data-driven evaluator so the
// authored scenarios, decisions, calculations, and artifact fields remain inspectable.
for (const type of [
  'systems-events', 'elements-purposes', 'boundary-stakeholders', 'stocks-flows', 'complexity-probe',
  'problem-statement', 'cld-builder', 'archetype-leverage', 'rich-picture', 'requirements-trace',
  'options-longlist', 'option-cards', 'scenario-options', 'positioning-canvas', 'service-blueprint',
  'premortem-register', 'safety-case', 'metrics-governance', 'incentive-map', 'adoption-plan',
  'evolution-roadmap', 'portfolio-decision', 'evidence-plan', 'model-simulation',
  'externality-governance', 'standards-platform', 'proposal-defence',
]) {
  register(type, {
    fields: (data) => genericFields(data),
    evaluate: (values, data) => numericResult(data, values),
  });
}

register('wardley-map', {
  fields: (data) => genericFields(data),
  evaluate: (values, data) => evaluateGeneric(data, values),
});

register('unit-economics', {
  fields: (data) => genericFields(data),
  evaluate: (values, data) => {
    const evaluated = evaluateGeneric(data, values);
    const contribution = values.contribution;
    if (contribution !== null && contribution !== undefined && !Number.isFinite(Number(contribution))) {
      return result(`${evaluated.text} Contribution must be numeric.`, true);
    }
    return evaluated;
  },
});

register('capstone-dossier', {
  fields: (data) => [
    group('revisions', 'Required revisions completed', (data.requiredRevisions ?? []).map((revision) => ({ value: revision, label: revision }))),
    ...['C1', 'C2', 'C3', 'C4', 'C5', 'C6'].map((id) => ({ name: id, label: `${id} self-audit score (0–4)`, type: 'number', default: '', min: 0, step: 1 })),
    ...Array.from({ length: 12 }, (_, index) => `D${index + 1}`).map((id) => ({ name: `${id}Artifact`, label: `${id} dossier artifact or reference`, type: 'textarea', default: '', required: true })),
    check('critical', 'Critical safety, legal, or privacy issue present', false),
  ],
  evaluate: (values, data, api) => {
    const capstone = api?.course?.capstone ?? globalThis.SYSTEMS_COURSE?.capstone;
    if (!capstone) return result('Capstone data unavailable.', true);
    const criteria = capstone.rubric.criteria.map((criterion) => criterion.id);
    const dossierIds = capstone.dossierRequirements.map((requirement) => requirement.id);
    const missingRevisions = (data.requiredRevisions ?? []).filter((revision) => !(values.revisions ?? []).includes(revision));
    const missingArtifacts = dossierIds.filter((id) => !substantiveText(values[`${id}Artifact`], { minLength: 20, minWords: 4 }));
    const scoreIssues = [];
    const scores = {};
    for (const id of criteria) {
      const score = values[id];
      if (score === undefined || score === null || score === '') scoreIssues.push(`${id} explicit self-audit score missing`);
      else if (!Number.isInteger(score) || score < 0 || score > 4) scoreIssues.push(`${id} score must be an integer from 0 to 4`);
      else scores[id] = score;
    }
    let evaluation = null;
    if (scoreIssues.length === 0) {
      try { evaluation = evaluateCapstone(capstone, scores, { criticalIssue: values.critical === true }); }
      catch (error) { scoreIssues.push(error.message); }
    }
    const ready = Boolean(evaluation?.passed) && missingRevisions.length === 0 && missingArtifacts.length === 0 && scoreIssues.length === 0;
    const readiness = ready
      ? 'Ready to request independent review; not a pass. This lab never auto-passes.'
      : 'Not ready: explicit scores, D1–D12 dossier artifacts, and required revisions must satisfy the rubric before independent review. This lab never auto-passes.';
    const scoreReport = evaluation
      ? `Self-audit ${evaluation.total}/${evaluation.maximumTotal}; risk ${evaluation.riskScore}/4.`
      : `Self-audit unavailable: ${scoreIssues.join('; ')}.`;
    return {
      ...result(`${scoreReport} Missing revisions: ${missingRevisions.join(', ') || 'none'}. Missing dossier artifacts: ${missingArtifacts.join(', ') || 'none'}. ${readiness}`, !ready),
      ready,
      evaluationPassed: Boolean(evaluation?.passed),
      missingRevisions,
      missingArtifacts,
    };
  },
});

export function evaluateLab(type, values, data, api) {
  const config = LAB_CONFIGS[type];
  if (!config) throw new Error(`Unknown lab type: ${type}`);
  const evaluated = config.evaluate(values, data, api);
  return typeof evaluated === 'string' ? result(evaluated) : evaluated;
}

const PROTECTED_KEYS = new Set([
  'expected', 'answer', 'tolerance', 'feedback', 'explanation', 'formula', 'modelAnswer', 'referenceAnswer',
  'expectedOutcome', 'distractorFeedback', 'rubric', 'scoring', 'checklistAnswers', 'answerKey',
]);

function cloneLabData(value) {
  if (Array.isArray(value)) return value.map(cloneLabData);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, cloneLabData(entry)]));
  return value;
}

function sanitizeLearnerData(value) {
  if (Array.isArray(value)) return value.map(sanitizeLearnerData);
  if (value && typeof value === 'object') {
    const output = {};
    for (const [key, entry] of Object.entries(value)) {
      if (PROTECTED_KEYS.has(key) || /^(?:expected|correct|authoritative)/i.test(key)) continue;
      output[key] = sanitizeLearnerData(entry);
    }
    return output;
  }
  return value;
}

function learnerSafeAlternative(type, data) {
  if (!type || !data || typeof data !== 'object') return data;
  return sanitizeLearnerData(cloneLabData(data));
}

export function labTextAlternative(data, type = null) {
  return escapeHtml(JSON.stringify(learnerSafeAlternative(type, data), null, 2));
}

function fieldId(lessonId, name) {
  return `${lessonId}-${name}`.replace(/[^a-zA-Z0-9_-]/g, '-');
}

function renderField(field, lessonId) {
  const id = fieldId(lessonId, field.name);
  const wrapper = element('div', 'lab-field');
  if (field.type === 'checkgroup') {
    const fieldset = element('fieldset', 'lab-card');
    fieldset.append(element('legend', '', field.label));
    for (const option of field.options) {
      const value = typeof option === 'string' ? option : option.value;
      const labelText = typeof option === 'string' ? option : option.label;
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.name = field.name;
      checkbox.value = value;
      checkbox.id = `${id}-${value}`.replace(/[^a-zA-Z0-9_-]/g, '-');
      checkbox.checked = typeof option === 'object' && option.checked !== undefined ? option.checked : (field.default ?? []).includes(value);
      const label = element('label', 'option-label');
      label.htmlFor = checkbox.id;
      label.append(checkbox, element('span', '', labelText));
      fieldset.append(label);
    }
    wrapper.append(fieldset);
    return wrapper;
  }
  const label = element('label', '', field.label);
  label.htmlFor = id;
  let input;
  if (field.type === 'textarea') {
    input = document.createElement('textarea');
    input.rows = 4;
  } else if (field.type === 'select') {
    input = document.createElement('select');
    for (const option of field.options) {
      const value = typeof option === 'string' ? option : option.value;
      const labelText = typeof option === 'string' ? option : option.label;
      const optionElement = element('option', '', labelText);
      optionElement.value = value;
      optionElement.selected = value === field.default;
      input.append(optionElement);
    }
  } else {
    input = document.createElement('input');
    input.type = field.type === 'number' ? 'number' : field.type === 'checkbox' ? 'checkbox' : 'text';
    if (field.type === 'number') {
      if (field.min !== undefined) input.min = String(field.min);
      input.step = String(field.step ?? 'any');
    }
  }
  input.id = id;
  input.name = field.name;
  input.required = Boolean(field.required);
  if (field.type === 'checkbox') input.checked = Boolean(field.default);
  else if (field.type !== 'select') input.value = field.default ?? '';
  label.append(input);
  wrapper.append(label);
  return wrapper;
}

function readForm(form, fields) {
  const values = {};
  for (const field of fields) {
    if (field.type === 'checkgroup') {
      values[field.name] = [...form.querySelectorAll(`input[name="${field.name}"]:checked`)].map((input) => input.value);
    } else if (field.type === 'checkbox') {
      values[field.name] = form.elements[field.name].checked;
    } else if (field.type === 'number') {
      const raw = form.elements[field.name].value;
      values[field.name] = raw === '' ? null : Number(raw);
    } else {
      values[field.name] = form.elements[field.name].value;
    }
  }
  return values;
}

export function renderLab(container, lesson, api) {
  const config = LAB_CONFIGS[lesson.lab.type];
  container.replaceChildren();
  if (!config) {
    container.append(element('p', 'lab-output warning', `Unknown lab type: ${lesson.lab.type}`));
    return;
  }
  container.append(element('p', '', lesson.lab.description));
  container.append(element('p', 'helper-text', 'Formative artifact lab · feedback is not saved and does not gate lesson completion or the coursework record.'));
  const fields = config.fields(lesson.lab.data, api);
  const form = element('form', 'lab-form');
  form.setAttribute('aria-label', lesson.lab.title);
  for (const field of fields) form.append(renderField(field, lesson.id));
  const submit = element('button', '', 'Run lab');
  submit.type = 'submit';
  const output = element('div', 'lab-output');
  output.setAttribute('role', 'status');
  output.setAttribute('aria-live', 'polite');
  form.append(submit, output);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    try {
      const evaluated = evaluateLab(lesson.lab.type, readForm(form, fields), lesson.lab.data, api);
      output.textContent = evaluated.text;
      output.classList.toggle('warning', Boolean(evaluated.warning));
    } catch (error) {
      output.textContent = error.message;
      output.classList.add('warning');
    }
  });
  const alternative = element('details', 'lab-alternative');
  alternative.append(element('summary', '', 'Data and text alternative'));
  const pre = document.createElement('pre');
  pre.textContent = JSON.stringify(learnerSafeAlternative(lesson.lab.type, lesson.lab.data), null, 2);
  alternative.append(pre);
  container.append(form, alternative);
}

if (globalThis.SystemsCourse) {
  globalThis.SystemsCourse.registerExtension('lab', renderLab);
}
