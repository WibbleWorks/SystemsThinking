import { escapeHtml, flattenLessons, formatMinutes, getLesson, sanitizeHtml, searchLessons } from './js/course.js';
import {
  addReviewItems,
  canAccessLesson,
  clearReviewItem,
  COURSE_CASE_LABELS,
  completeMilestone,
  computeProgress,
  exportProgress,
  importProgress,
  loadProgressResult,
  normaliseProgress,
  recordCaseSelection as recordLocalCaseSelection,
  recordNanoProject as recordNanoProjectEvidence,
  recordProposalReview as recordLocalProposalReview,
  recordQuizAttempt,
  recordCapstoneResult as recordIndependentCapstone,
  saveProgress,
  STORAGE_KEY,
} from './js/progress.js';
import { createNavigator, getAdjacentLessons, isLessonRouteHash, parseLessonHash } from './js/navigation.js';
import { certificateEligible, createCertificateModel, renderCertificate, reviewScheduled } from './js/study-tools.js';

const course = globalThis.SYSTEMS_COURSE;
if (!course) throw new Error('Course data failed to load.');
const lessons = flattenLessons(course);
const questionLessonById = new Map(lessons.flatMap((lesson) => (lesson.quiz?.questions ?? []).map((question) => [question.id, lesson])));
const authoritativeQuestionIds = new Set(questionLessonById.keys());
const extensions = { quiz: null, lab: null, capstone: null };
let loadedProgress = loadProgressResult(localStorage, lessons, course.capstone, course.nanoProjects);
let progress = loadedProgress.progress;
let progressReadOnly = Boolean(loadedProgress.error);
let currentLessonId = null;
let lastPersistedRaw = null;
try { lastPersistedRaw = localStorage.getItem(STORAGE_KEY); } catch { lastPersistedRaw = null; }

const byId = (id) => document.getElementById(id);
const elements = {
  main: byId('main-content'),
  header: document.querySelector('.site-header'),
  sidebar: byId('course-sidebar'),
  nav: byId('lesson-nav'),
  search: byId('lesson-search'),
  status: byId('status-message'),
  article: byId('lesson-article'),
  kicker: byId('lesson-kicker'),
  title: byId('lesson-title'),
  subtitle: byId('lesson-subtitle'),
  meta: byId('lesson-meta'),
  outcomes: byId('lesson-outcomes'),
  content: byId('lesson-content'),
  business: byId('business-lens'),
  technical: byId('technical-lens'),
  worked: byId('worked-example'),
  exercise: byId('lesson-exercise'),
  misconception: byId('lesson-misconception'),
  failures: byId('lesson-failures'),
  sources: byId('lesson-sources'),
  labHeading: byId('lab-heading'),
  lab: byId('lab-root'),
  quiz: byId('quiz-root'),
  notesPanel: byId('notes-panel'),
  notesButton: byId('notes-button'),
  notesText: byId('notes-text'),
  capstone: byId('capstone-root'),
  previous: byId('previous-lesson'),
  next: byId('next-lesson'),
  progressText: byId('progress-text'),
  progressPercent: byId('progress-percent'),
  progressTrack: byId('progress-track'),
  progressFill: byId('progress-fill'),
  theme: byId('theme-toggle'),
  menu: byId('menu-toggle'),
  certificate: byId('certificate-button'),
  export: byId('export-button'),
  downloadOriginal: byId('download-original-button'),
  resetProgress: byId('reset-progress-button'),
};

function setStatus(message, isError = false) {
  elements.status.textContent = message;
  elements.status.classList.toggle('error', isError);
}

function setRecoveryControls(readOnly) {
  elements.downloadOriginal.hidden = !readOnly;
  elements.resetProgress.hidden = !readOnly;
}

if (progressReadOnly) {
  const backupMessage = loadedProgress.backupError
    ? 'The invalid original remains in storage, but the backup could not be written.'
    : 'The original data was backed up.';
  setStatus(`Stored progress could not be validated. ${backupMessage} Progress is read-only; import a valid backup to continue, download the original data, or reset local progress.`, true);
  elements.export.disabled = true;
  elements.export.textContent = 'Export unavailable';
  setRecoveryControls(true);
} else {
  setRecoveryControls(false);
}

function updateProgress() {
  const summary = computeProgress(progress, lessons);
  elements.progressText.textContent = `${summary.completed} / ${summary.total} lessons`;
  elements.progressPercent.textContent = `${summary.percent}%`;
  elements.progressTrack.setAttribute('aria-valuenow', String(summary.percent));
  elements.progressFill.style.width = `${summary.percent}%`;
  const complete = certificateEligible(progress, course);
  elements.certificate.disabled = !complete;
  elements.certificate.textContent = complete ? 'Print coursework record' : 'Coursework record locked';
}

let lastPersistError = null;

function persist(next = null) {
  lastPersistError = null;
  if (progressReadOnly) {
    const preservation = loadedProgress.backupError
      ? 'The invalid original remains in storage, but the backup could not be written.'
      : 'The original data was preserved.';
    setStatus(`Stored progress is read-only because validation failed. Import a valid backup to continue; ${preservation}`, true);
    return false;
  }
  const candidate = next ?? progress;
  let storedRaw;
  try {
    storedRaw = localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    lastPersistError = error;
    setStatus(`Progress could not be saved: ${error.message}`, true);
    return false;
  }
  if (storedRaw !== lastPersistedRaw) {
    syncFromStorage();
    lastPersistError = new Error('Progress changed in another tab; loaded the latest saved progress. Retry your change.');
    setStatus(lastPersistError.message, true);
    return false;
  }
  try {
    const clean = normaliseProgress(candidate, lessons, {
      requirePassingAttempts: true,
      capstone: course.capstone,
      nanoProjects: course.nanoProjects,
    });
    const serialized = JSON.stringify(clean);
    saveProgress(localStorage, clean);
    progress = clean;
    lastPersistedRaw = serialized;
  } catch (error) {
    lastPersistError = error;
    setStatus(`Progress could not be saved: ${error.message}`, true);
    return false;
  }
  updateProgress();
  return true;
}

function syncFromStorage() {
  loadedProgress = loadProgressResult(localStorage, lessons, course.capstone, course.nanoProjects);
  progress = loadedProgress.progress;
  progressReadOnly = Boolean(loadedProgress.error);
  try { lastPersistedRaw = localStorage.getItem(STORAGE_KEY); } catch { lastPersistedRaw = null; }
  if (progressReadOnly) {
    elements.export.disabled = true;
    elements.export.textContent = 'Export unavailable';
    setRecoveryControls(true);
  } else {
    elements.export.disabled = false;
    elements.export.textContent = 'Export';
    setRecoveryControls(false);
  }
  applyTheme();
  renderSidebar();
  updateProgress();
  if (currentLessonId) {
    const lesson = getLesson(lessons, currentLessonId);
    if (lesson) {
      renderPagination(lesson);
      syncCaseDependentUI(lesson);
    }
    if (!canAccess(currentLessonId)) {
      const fallback = lessons[0];
      if (fallback && canAccess(fallback.id)) {
        currentLessonId = fallback.id;
        window.history.replaceState(null, '', `#lesson=${fallback.id}`);
        renderLesson(fallback.id, { persistState: false });
      } else {
        elements.article.hidden = true;
      }
    }
  }
}

function canAccess(id) {
  return canAccessLesson(id, lessons, progress);
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function renderSidebar() {
  const query = elements.search.value;
  elements.nav.replaceChildren();
  for (const level of course.levels) {
    const filtered = searchLessons(level.lessons, query);
    if (filtered.length === 0) continue;
    const group = makeElement('section', 'level-group');
    group.append(makeElement('h2', 'level-heading', `${level.id} · ${level.name} · ${level.passingScore}%`));
    for (const lesson of filtered) {
      const accessible = canAccess(lesson.id);
      const complete = progress.completedLessons.includes(lesson.id);
      const button = makeElement('button', `lesson-link${accessible ? '' : ' locked'}`);
      button.type = 'button';
      button.dataset.lessonId = lesson.id;
      button.setAttribute('aria-current', String(currentLessonId === lesson.id));
      button.setAttribute('aria-disabled', String(!accessible));
      button.disabled = !accessible;
      const lockParts = [...(lesson.prerequisites ?? [])];
      for (const projectId of lesson.artifactPrerequisites ?? []) lockParts.push(`${projectId} nano-project evidence`);
      if (lesson.id === 'ST-PHD-30') lockParts.push('approved or revised Lesson 29 proposal review');
      button.title = accessible ? lesson.title : `Locked: complete ${lockParts.join(', ')} first`;
      button.append(
        makeElement('span', 'lesson-number', String(lesson.number).padStart(2, '0')),
        makeElement('span', 'lesson-link-title', lesson.title),
        makeElement('span', 'lesson-state', lesson.id === 'ST-PHD-30' ? (progress.capstoneResult ? 'Review recorded' : accessible ? 'Review required' : 'Locked') : complete ? 'Passed' : accessible ? 'Open' : 'Locked'),
      );
      button.addEventListener('click', () => navigator.goTo(lesson.id, 'sidebar'));
      group.append(button);
    }
    elements.nav.append(group);
  }
  if (elements.nav.children.length === 0) elements.nav.append(makeElement('p', 'helper-text', 'No lessons match this search.'));
}

function selectedCaseSignature(selected) {
  return selected ? `${selected.source}:${selected.id}:${selected.label}:${selected.authorisedSanitised === true}:${selected.equivalentProtections === true}` : '';
}

function snapshotForm(container) {
  const snapshot = new Map();
  for (const field of container.querySelectorAll('input[id], textarea[id], select[id]')) {
    snapshot.set(field.id, {
      value: field.type === 'checkbox' ? undefined : field.value,
      checked: field.type === 'checkbox' ? field.checked : undefined,
    });
  }
  return snapshot;
}

function restoreForm(container, snapshot) {
  for (const [id, state] of snapshot) {
    const field = document.getElementById(id);
    if (!field) continue;
    if (field.type === 'checkbox') field.checked = state.checked;
    else field.value = state.value;
  }
}

function syncCaseDependentUI(lesson) {
  if (!Array.isArray(lesson.casePacks) || lesson.casePacks.length === 0) return;
  const panel = byId('case-selection-panel');
  if (!panel) return;
  const selected = progress.selectedCase;
  if (panel.dataset.caseSignature === selectedCaseSignature(selected)) return;
  const selector = byId('case-selector');
  if (selector) selector.value = selected?.source === 'own-organisation' ? 'own-organisation' : selected?.id ?? '';
  const ownFields = byId('own-case-fields');
  if (ownFields) ownFields.hidden = selected?.source !== 'own-organisation';
  if (selected?.source === 'own-organisation') {
    const ownLabel = byId('own-case-label');
    if (ownLabel) ownLabel.value = selected.label ?? '';
    const ownAuthorised = byId('own-case-authorised');
    if (ownAuthorised) ownAuthorised.checked = selected.authorisedSanitised === true;
    const ownProtections = byId('own-case-protections');
    if (ownProtections) ownProtections.checked = selected.equivalentProtections === true;
  }
  panel.dataset.caseSignature = selectedCaseSignature(selected);
  renderExercise(lesson);
  if (currentLessonId === 'ST-PHD-30') {
    const snapshot = snapshotForm(elements.capstone);
    renderCapstone();
    restoreForm(elements.capstone, snapshot);
  }
}

function renderExercise(lesson) {
  elements.exercise.replaceChildren();
  for (const [key, label] of [['guided', '01 · Guided'], ['variation', '02 · Variation'], ['transfer', '03 · Transfer']]) {
    const card = makeElement('div', 'exercise-card');
    card.append(makeElement('h3', '', label));
    const list = makeElement('ul');
    for (const item of lesson.exercise[key]) list.append(makeElement('li', '', item));
    card.append(list);
    elements.exercise.append(card);
  }
  const selected = progress.selectedCase;
  if (!selected) return;
  const guidance = makeElement('div', 'exercise-card selected-case-guidance');
  guidance.id = 'selected-case-guidance';
  guidance.append(makeElement('h3', '', 'Selected-case transfer guidance'));
  guidance.append(makeElement('p', '', `${selected.label}${selected.source === 'own-organisation' ? ' · authorised/sanitised and equivalent protections are unverified local attestations' : ' · fictional course pack'}`));
  const minimums = selected.source === 'course-pack'
    ? course.capstone?.caseSafetyMinimums?.[selected.id] ?? []
    : [course.capstone?.dataUseRule, 'Map equivalent protections for people, permissions, human approval, negative outcomes, and audit evidence in the transfer artifact.'].filter(Boolean);
  const list = makeElement('ul');
  for (const item of minimums) list.append(makeElement('li', '', item));
  guidance.append(list);
  guidance.append(makeElement('p', 'helper-text', 'Apply this shared guidance to the transfer work above. Selection never gates content and does not verify authorisation or completion.'));
  elements.exercise.append(guidance);
}

function renderFailures(lesson) {
  const table = makeElement('table');
  const caption = makeElement('caption', 'sr-only', 'Failure modes, signals, and responses');
  const thead = makeElement('thead');
  const header = makeElement('tr');
  for (const label of ['Failure mode', 'Observable signal', 'Control response']) header.append(makeElement('th', '', label));
  thead.append(header);
  const tbody = makeElement('tbody');
  for (const failure of lesson.failureModes) {
    const row = makeElement('tr');
    row.append(makeElement('td', '', failure.mode), makeElement('td', '', failure.signal), makeElement('td', '', failure.response));
    tbody.append(row);
  }
  table.append(caption, thead, tbody);
  elements.failures.replaceChildren(table);
}

function renderSources(lesson) {
  elements.sources.replaceChildren();
  for (const source of lesson.sources) {
    const item = makeElement('li');
    if (source.url && /^https:\/\//i.test(source.url)) {
      const link = makeElement('a', '', source.title);
      link.href = source.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer nofollow';
      item.append(link);
    } else {
      item.textContent = source.title;
    }
    if (source.reviewedAt) item.append(makeElement('span', 'helper-text', ` · reviewed ${source.reviewedAt}`));
    elements.sources.append(item);
  }
  elements.sources.append(makeElement('li', 'helper-text', 'Currency rule: reverify fast-moving vendor, market, standards, and regulatory claims before relying on them.'));
}

function renderNanoProject(lesson) {
  const spec = course.nanoProjects?.find((item) => item.anchorLesson === lesson.id);
  if (!spec) return;
  const record = progress.nanoProjects?.[spec.id];
  const completed = Boolean(record) && (spec.id !== 'PhD' || progress.completedLessons.includes('ST-NANO'));
  const panel = makeElement('section', 'manual-section nano-project-panel');
  panel.id = 'nano-project-panel';
  panel.dataset.projectId = spec.id;
  panel.append(makeElement('h2', '', `${spec.level} nano-project · ${spec.title}`));
  panel.append(makeElement('p', '', `Input: ${spec.input}`));
  panel.append(makeElement('p', '', `Required artifact: ${spec.artifact}`));
  panel.append(makeElement('p', 'helper-text', 'Inspectable artifact text and every confirmation are required. Checkbox clicks alone do not complete this project; other level projects add no lesson prerequisite.'));
  const instructions = makeElement('ul');
  for (const item of [...spec.failureSignatures.map((text) => `Failure signature: ${text}`), `Extension: ${spec.extension}`, ...spec.businessEvidenceOptions.map((text) => `Business evidence option: ${text}`), ...spec.technicalEvidenceOptions.map((text) => `Technical evidence option: ${text}`)]) {
    instructions.append(makeElement('li', '', item));
  }
  panel.append(instructions);
  const form = makeElement('form', 'nano-form');
  form.setAttribute('aria-label', `${spec.title} artifact evidence`);
  const artifactInputs = spec.requiredArtifactFields.map((field) => {
    const label = makeElement('label', '', field.label);
    const input = document.createElement('textarea');
    input.id = `nano-${spec.id}-artifact-${field.id}`;
    input.name = `artifact-${field.id}`;
    input.dataset.artifactField = field.id;
    input.required = true;
    input.maxLength = 20000;
    input.disabled = completed;
    input.value = record?.artifacts?.[field.id] ?? '';
    label.htmlFor = input.id;
    form.append(label, input);
    return input;
  });
  const checkboxes = spec.checklist.map((item) => {
    const label = makeElement('label', 'option-label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.name = 'nano-confirmation';
    checkbox.value = item.id;
    checkbox.dataset.confirmationId = item.id;
    checkbox.id = `nano-${spec.id}-confirmation-${item.id}`;
    checkbox.disabled = completed;
    checkbox.checked = record?.confirmations?.[item.id] === true;
    label.htmlFor = checkbox.id;
    label.append(checkbox, makeElement('span', '', item.label));
    form.append(label);
    return checkbox;
  });
  const button = makeElement('button', '', completed ? 'Nano-project recorded' : 'Record nano-project evidence');
  button.id = 'nano-complete';
  button.type = 'submit';
  const update = () => {
    button.disabled = completed || artifactInputs.some((input) => !input.value.trim()) || checkboxes.some((checkbox) => !checkbox.checked);
  };
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (progressReadOnly) {
      setStatus('Progress is read-only until a valid backup is imported.', true);
      return;
    }
    const evidence = {
      completedAt: new Date().toISOString(),
      artifacts: Object.fromEntries(artifactInputs.map((input) => [input.dataset.artifactField, input.value])),
      confirmations: Object.fromEntries(checkboxes.map((checkbox) => [checkbox.dataset.confirmationId, checkbox.checked])),
    };
    try {
      const next = spec.id === 'PhD'
        ? completeMilestone(progress, 'ST-NANO', evidence, spec)
        : recordNanoProjectEvidence(progress, spec.id, evidence, spec);
      if (!persist(next)) return;
      renderSidebar();
      renderPagination(lesson);
      button.textContent = 'Nano-project recorded';
      button.disabled = true;
      for (const input of [...artifactInputs, ...checkboxes]) input.disabled = true;
      setStatus(spec.id === 'PhD' ? 'PhD artifact evidence recorded. Lesson 29 is available; this is not independent capstone assessment.' : `${spec.level} nano-project artifact evidence recorded locally; no new lesson gate was added.`);
    } catch (error) {
      setStatus(`Nano-project recording rejected: ${error.message}`, true);
    }
  });
  form.append(button);
  panel.append(form);
  elements.content.append(panel);
  update();
}

function renderProposalReview(lesson) {
  if (lesson.id !== 'ST-PHD-29') return;
  const record = progress.proposalReview;
  const panel = makeElement('section', 'manual-section proposal-review-panel');
  panel.id = 'proposal-review-panel';
  panel.append(makeElement('h2', '', 'Local proposal readiness review'));
  panel.append(makeElement('p', '', 'Lesson 30 requires Lesson 29 and an approved or revised proposal record. Passing the quiz or clicking the lab is insufficient.'));
  panel.append(makeElement('p', 'metric warning', 'Local attestation is unverified · not independent human proof or review'));
  const form = makeElement('form', 'proposal-review-form');
  form.setAttribute('aria-label', 'Unverified local proposal review');
  const statusLabel = makeElement('label', '', 'Local status (unverified)');
  const status = document.createElement('select');
  status.id = 'proposal-status';
  for (const value of ['approved', 'revised']) {
    const option = makeElement('option', '', `${value} (local/unverified)`);
    option.value = value;
    status.append(option);
  }
  status.value = record?.status ?? 'approved';
  statusLabel.htmlFor = status.id;
  form.append(statusLabel, status);
  const fields = {};
  for (const [key, id, labelText, multiline] of [
    ['proposalArtifact', 'proposal-artifact', 'Proposal artifact or reference', true],
    ['panelFeedback', 'proposal-panel-feedback', 'Panel feedback', true],
    ['revisionLog', 'proposal-revision-log', 'Revision log and decision rationale', true],
    ['reviewerName', 'proposal-reviewer-name', 'Reviewer name/metadata (local, unverified)', false],
    ['reviewerRole', 'proposal-reviewer-role', 'Reviewer role/metadata (local, unverified)', false],
    ['reviewedAt', 'proposal-reviewed-at', 'Reviewed at (ISO date)', false],
  ]) {
    const label = makeElement('label', '', labelText);
    const input = document.createElement(multiline ? 'textarea' : 'input');
    input.id = id;
    input.required = true;
    input.maxLength = multiline ? 20000 : 160;
    input.disabled = Boolean(progress.capstoneResult);
    input.value = key === 'reviewerName' ? record?.reviewer?.name ?? '' : key === 'reviewerRole' ? record?.reviewer?.role ?? '' : key === 'reviewedAt' ? record?.reviewedAt ?? new Date().toISOString() : record?.[key] ?? '';
    if (key === 'reviewedAt') {
      input.addEventListener('input', () => { input.dataset.userEdited = 'true'; });
    }
    label.htmlFor = id;
    form.append(label, input);
    fields[key] = input;
  }
  if (progress.capstoneResult) {
    status.disabled = true;
    panel.append(makeElement('p', 'metric warning', 'Proposal review is locked because capstone local evidence has been recorded.'));
  }
  const attestationLabel = makeElement('label', 'option-label');
  const attestation = document.createElement('input');
  attestation.type = 'checkbox';
  attestation.id = 'proposal-local-attestation';
  attestation.checked = record?.localAttestation === true;
  attestation.disabled = Boolean(progress.capstoneResult);
  attestationLabel.htmlFor = attestation.id;
  attestationLabel.append(attestation, makeElement('span', '', 'I attest that this is a local proposal-readiness record. I understand it is unverified and is not independent human proof.'));
  form.append(attestationLabel);
  const locked = Boolean(progress.capstoneResult);
  const button = makeElement('button', '', locked ? 'Proposal review locked' : record ? 'Update local proposal review' : 'Record local proposal review');
  button.id = 'proposal-review-save';
  button.type = 'submit';
  button.disabled = locked;
  form.append(button);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (progressReadOnly) {
      setStatus('Progress is read-only until a valid backup is imported.', true);
      return;
    }
    try {
      const submittedReviewedAt = fields.reviewedAt.dataset.userEdited === 'true' || Boolean(record?.reviewedAt)
        ? fields.reviewedAt.value
        : new Date().toISOString();
      const next = recordLocalProposalReview(progress, {
        status: status.value,
        proposalArtifact: fields.proposalArtifact.value,
        panelFeedback: fields.panelFeedback.value,
        revisionLog: fields.revisionLog.value,
        reviewedAt: submittedReviewedAt,
        reviewer: { name: fields.reviewerName.value, role: fields.reviewerRole.value },
        localAttestation: attestation.checked,
        attestationStatus: 'unverified-local',
      }, lessons);
      if (!persist(next)) return;
      renderSidebar();
      renderPagination(lesson);
      button.textContent = 'Update local proposal review';
      setStatus(`Local ${status.value} proposal review recorded with unverified attestation; this is not independent human approval.`);
    } catch (error) {
      setStatus(`Proposal review rejected: ${error.message}`, true);
    }
  });
  panel.append(form);
  elements.content.append(panel);
}

function renderCaseSelector(lesson) {
  if (!Array.isArray(lesson.casePacks) || lesson.casePacks.length === 0) return;
  const selected = progress.selectedCase;
  const panel = makeElement('section', 'manual-section case-selection-panel');
  panel.id = 'case-selection-panel';
  panel.append(makeElement('h2', '', 'Selected case orientation'));
  panel.append(makeElement('p', '', 'Choose a fictional pack or an authorised, sanitised own-organisation case. Selection guides transfer work and is required before recording capstone local evidence (and therefore before the coursework record); it never gates individual lessons or quizzes.'));
  const label = makeElement('label', '', 'Case pack (required for capstone)');
  const selector = document.createElement('select');
  selector.id = 'case-selector';
  const placeholder = makeElement('option', '', 'Choose a case');
  placeholder.value = '';
  placeholder.disabled = true;
  placeholder.selected = !selected;
  selector.append(placeholder);
  for (const id of lesson.casePacks) {
    const option = makeElement('option', '', `${COURSE_CASE_LABELS[id] ?? id} (fictional)`);
    option.value = id;
    option.selected = selected?.id === id;
    selector.append(option);
  }
  const ownOption = makeElement('option', '', 'Own organisation — authorised and sanitised');
  ownOption.value = 'own-organisation';
  ownOption.selected = selected?.source === 'own-organisation';
  selector.append(ownOption);
  label.htmlFor = selector.id;
  panel.append(label, selector);
  const ownFields = makeElement('div', 'own-case-fields');
  ownFields.id = 'own-case-fields';
  ownFields.hidden = selected?.source !== 'own-organisation';
  const ownLabel = makeElement('label', '', 'Own-case label');
  const ownLabelInput = document.createElement('input');
  ownLabelInput.id = 'own-case-label';
  ownLabelInput.maxLength = 120;
  ownLabelInput.value = selected?.source === 'own-organisation' ? selected.label : '';
  ownLabel.htmlFor = ownLabelInput.id;
  ownFields.append(ownLabel, ownLabelInput);
  const ownAuthorised = document.createElement('input');
  ownAuthorised.type = 'checkbox';
  ownAuthorised.id = 'own-case-authorised';
  ownAuthorised.checked = selected?.authorisedSanitised === true;
  const authorisedLabel = makeElement('label', 'option-label', 'Authorisation and sanitisation are documented (unverified local attestation)');
  authorisedLabel.htmlFor = ownAuthorised.id;
  authorisedLabel.prepend(ownAuthorised);
  const ownProtections = document.createElement('input');
  ownProtections.type = 'checkbox';
  ownProtections.id = 'own-case-protections';
  ownProtections.checked = selected?.equivalentProtections === true;
  const protectionsLabel = makeElement('label', 'option-label', 'Equivalent protections and evidence will be documented (unverified local attestation)');
  protectionsLabel.htmlFor = ownProtections.id;
  protectionsLabel.prepend(ownProtections);
  const saveOwn = makeElement('button', '', 'Save own-case selection');
  saveOwn.id = 'own-case-save';
  saveOwn.type = 'button';
  ownFields.append(authorisedLabel, protectionsLabel, saveOwn);
  panel.append(ownFields);
  panel.append(makeElement('p', 'helper-text', 'The selector does not verify authorisation, sanitisation, equivalent protections, or current vendor claims.'));
  const showSelectedGuidance = () => {
    panel.dataset.caseSignature = selectedCaseSignature(progress.selectedCase);
    renderExercise(lesson);
    if (currentLessonId === 'ST-PHD-30') renderCapstone();
  };
  selector.addEventListener('change', () => {
    ownFields.hidden = selector.value !== 'own-organisation';
    if (!selector.value || selector.value === 'own-organisation') return;
    if (progressReadOnly) {
      setStatus('Progress is read-only until a valid backup is imported.', true);
      return;
    }
    try {
      const next = recordLocalCaseSelection(progress, { id: selector.value, label: COURSE_CASE_LABELS[selector.value] ?? selector.value, source: 'course-pack' }, lessons);
      if (!persist(next)) {
        selector.value = progress.selectedCase?.source === 'course-pack' ? progress.selectedCase.id : '';
        ownFields.hidden = selector.value !== 'own-organisation';
        return;
      }
      showSelectedGuidance();
      setStatus('Fictional case selection saved locally for transfer guidance.');
    } catch (error) {
      selector.value = progress.selectedCase?.source === 'course-pack' ? progress.selectedCase.id : '';
      ownFields.hidden = selector.value !== 'own-organisation';
      setStatus(`Case selection rejected: ${error.message}`, true);
    }
  });
  saveOwn.addEventListener('click', () => {
    if (progressReadOnly) {
      setStatus('Progress is read-only until a valid backup is imported.', true);
      return;
    }
    try {
      const next = recordLocalCaseSelection(progress, {
        id: 'own-organisation',
        label: ownLabelInput.value,
        source: 'own-organisation',
        authorisedSanitised: ownAuthorised.checked,
        equivalentProtections: ownProtections.checked,
        attestationStatus: 'unverified-local',
      }, lessons);
      if (!persist(next)) return;
      showSelectedGuidance();
      setStatus('Own-case selection saved with unverified local attestations; authorisation and equivalent protections still require artifact evidence.');
    } catch (error) {
      setStatus(`Own-case selection rejected: ${error.message}`, true);
    }
  });
  panel.dataset.caseSignature = selectedCaseSignature(selected);
  elements.content.append(panel);
}

function renderDiagnostic(lesson) {
  if (lesson.number !== 1 || !course.diagnostic) return;
  const diagnostic = course.diagnostic;
  const panel = makeElement('section', 'manual-section diagnostic-panel');
  panel.id = 'diagnostic-panel';
  panel.append(makeElement('h2', '', diagnostic.title));
  panel.append(makeElement('p', '', diagnostic.instructions));
  panel.append(makeElement('p', 'helper-text', 'Ungraded · locksContent: false · responses do not affect passing or certificates.'));
  const form = makeElement('form', 'diagnostic-form');
  form.id = 'diagnostic-form';
  const selectors = diagnostic.areas.map((area) => {
    const label = makeElement('label', '', area.question);
    const select = document.createElement('select');
    select.id = `diagnostic-${area.id}`;
    select.dataset.areaId = area.id;
    const placeholder = makeElement('option', '', 'Prefer not to say');
    placeholder.value = '';
    select.append(placeholder);
    area.options.forEach((text, index) => {
      const option = makeElement('option', '', text);
      option.value = String(index);
      select.append(option);
    });
    label.htmlFor = select.id;
    form.append(label, select);
    return { area, select };
  });
  const button = makeElement('button', '', 'Show optional support');
  button.type = 'submit';
  const output = makeElement('div', 'lab-output');
  output.id = 'diagnostic-support';
  output.setAttribute('role', 'status');
  output.setAttribute('aria-live', 'polite');
  form.append(button, output);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    output.replaceChildren();
    const selected = selectors.filter(({ select }) => select.value !== '');
    if (selected.length === 0) {
      output.textContent = 'No responses selected. All course content remains open; you can revisit this optional diagnostic at any time.';
      return;
    }
    const list = makeElement('ul');
    for (const { area, select } of selected) {
      const selectedText = select.selectedOptions[0]?.textContent ?? '';
      const optionIndex = Number(select.value);
      const support = Number.isInteger(optionIndex) ? area.optionSupport?.[optionIndex] ?? area.support : area.support;
      list.append(makeElement('li', '', `Selected: ${selectedText} — ${support}`));
    }
    output.append(makeElement('p', '', 'Optional support only — no content is locked and no score was recorded.'), list);
  });
  panel.append(form);
  elements.content.append(panel);
}

function renderCapstone() {
  let capstone = course.capstone;
  const selected = progress.selectedCase;
  if (capstone && selected?.source === 'course-pack' && capstone.caseSafetyMinimums?.[selected.id]) {
    capstone = { ...capstone, caseSafetyMinimums: { [COURSE_CASE_LABELS[selected.id] ?? selected.id]: capstone.caseSafetyMinimums[selected.id] } };
  } else if (capstone && !selected) {
    capstone = {
      ...capstone,
      caseSafetyMinimums: Object.fromEntries(Object.entries(capstone.caseSafetyMinimums ?? {}).map(([id, minimums]) => [COURSE_CASE_LABELS[id] ?? id, minimums])),
    };
  } else if (capstone && selected?.source === 'own-organisation') {
    capstone = {
      ...capstone,
      caseSafetyMinimums: {
        'Own organisation · unverified local selection': [
          capstone.dataUseRule,
          'Document equivalent protections for people, permissions, human approval, negative outcomes, and audit evidence.',
        ].filter(Boolean),
      },
    };
  }
  if (currentLessonId !== 'ST-PHD-30' || !capstone) {
    elements.capstone.hidden = true;
    elements.capstone.replaceChildren();
    return;
  }
  elements.capstone.hidden = false;
  elements.capstone.innerHTML = `
    <p class="eyebrow">Independent assessment</p>
    <h2 id="capstone-heading">${escapeHtml(capstone.title)}</h2>
    <p>${escapeHtml(capstone.independenceRule)}</p>
    ${selected ? `<p class="helper-text" id="capstone-case-selection">Selected case: ${escapeHtml(selected.label)} · safety guidance below reflects this local selection.</p>` : ''}
    <p class="metric warning">Independent human review required · never auto-passed</p>
    <h3>Dossier requirements</h3>
    <ol>${capstone.dossierRequirements.map((item) => `<li><strong>${escapeHtml(item.title)}</strong> — ${escapeHtml(item.description)}</li>`).join('')}</ol>
    <h3>Rubric and pass rule</h3>
    <div class="table-wrapper" tabindex="0" role="region" aria-label="Capstone rubric criteria table"><table><thead><tr><th>ID</th><th>Criterion</th></tr></thead><tbody>
      ${capstone.rubric.criteria.map((criterion) => `<tr><td>${escapeHtml(criterion.id)}</td><td>${escapeHtml(criterion.title)}${criterion.risk ? ' (risk criterion)' : ''}</td></tr>`).join('')}
    </tbody></table></div>
    <p>${escapeHtml(capstone.rubric.passRule.description)}</p>
    <h3>Defence checklist</h3>
    <ul>${capstone.defenceChecklist.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
  `;
  if (extensions.capstone) extensions.capstone(elements.capstone, capstone, api);
}

function renderPagination(lesson) {
  const adjacent = getAdjacentLessons(lessons, lesson.id);
  for (const [key, button, direction] of [['previous', elements.previous, -1], ['next', elements.next, 1]]) {
    const target = adjacent[key];
    button.disabled = !target || !canAccess(target.id);
    button.textContent = target ? `${direction < 0 ? '←' : ''} ${target.title} ${direction > 0 ? '→' : ''}` : key === 'previous' ? 'Start of course' : 'End of course';
    button.onclick = target ? () => navigator.goTo(target.id, key) : null;
  }
}

function renderLesson(id, { persistState = true } = {}) {
  const lesson = getLesson(lessons, id);
  if (!lesson) {
    setStatus(`Unknown lesson: ${id}`, true);
    return;
  }
  currentLessonId = id;
  if (persistState) {
    const visitedAt = new Date().toISOString();
    const nextProgress = { ...progress, currentLessonId: id, lastVisited: visitedAt };
    persist(nextProgress);
  }
  document.title = `${lesson.title} · Systems Thinking & Design`;
  elements.kicker.textContent = `${lesson.levelId} · Lesson ${lesson.number} / ${lessons.length} · ${lesson.levelName}`;
  elements.title.textContent = lesson.title;
  elements.subtitle.textContent = lesson.subtitle;
  elements.meta.replaceChildren(
    makeElement('span', '', formatMinutes(lesson.estimatedMinutes)),
    makeElement('span', '', lesson.difficulty),
    makeElement('span', '', `${lesson.quiz.passingScore}% to pass`),
    makeElement('span', '', `${lesson.quiz.questions.length} question bank`),
  );
  elements.outcomes.replaceChildren(...lesson.outcomes.map((outcome) => makeElement('li', '', outcome)));
  elements.content.innerHTML = `<section id="opening-example" class="lesson-section"><h3>Opening example</h3><p>${escapeHtml(lesson.openingExample)}</p></section>${lesson.content.map((section) => `
    <section class="lesson-section">
      <h3>${sanitizeHtml(section.heading)}</h3>
      <div>${sanitizeHtml(section.body)}</div>
    </section>
  `).join('')}`;
  renderDiagnostic(lesson);
  renderNanoProject(lesson);
  renderProposalReview(lesson);
  elements.business.innerHTML = sanitizeHtml(lesson.businessLens);
  elements.technical.innerHTML = sanitizeHtml(lesson.technicalLens);
  elements.worked.innerHTML = `
    <p><strong>Scenario:</strong> ${sanitizeHtml(lesson.workedExample.scenario)}</p>
    <ol>${lesson.workedExample.steps.map((step) => `<li>${sanitizeHtml(step)}</li>`).join('')}</ol>
    <p><strong>Result:</strong> ${sanitizeHtml(lesson.workedExample.result)}</p>
  `;
  renderExercise(lesson);
  renderCaseSelector(lesson);
  elements.misconception.innerHTML = `
    <p class="misconception-claim">“${sanitizeHtml(lesson.misconception.claim)}”</p>
    <p><strong>Self-check:</strong> ${sanitizeHtml(lesson.misconception.selfCheck)}</p>
  `;
  renderFailures(lesson);
  renderSources(lesson);
  elements.labHeading.textContent = lesson.lab.title;
  elements.lab.innerHTML = `<p>${sanitizeHtml(lesson.lab.description)}</p><p class="helper-text">Interactive controls are prepared in the lab module.</p>`;
  elements.quiz.innerHTML = `<p>${lesson.quiz.questions.length} questions in the bank · ${lesson.quiz.sampleSize} sampled · ${lesson.quiz.passingScore}% required to complete this lesson.</p><p class="helper-text">Constructed responses are formative self-assessment; only the objective ratio provides completion evidence, never independent assessment.</p>`;
  elements.notesText.value = progress.notes[id] ?? '';
  renderCapstone();
  renderPagination(lesson);
  renderSidebar();
  if (extensions.lab) extensions.lab(elements.lab, lesson, api);
  if (extensions.quiz) extensions.quiz(elements.quiz, lesson, api);
  closeNav();
}

const navigator = createNavigator({
  lessons,
  canAccess,
  render: (id) => {
    renderLesson(id);
    elements.main.focus({ preventScroll: true });
  },
  getHash: () => window.location.hash,
  setHash: (value) => window.history.replaceState(null, '', value),
});

window.addEventListener('hashchange', () => {
  const hash = window.location.hash;
  if (!isLessonRouteHash(hash)) return;
  const requestedId = parseLessonHash(hash);
  if (!requestedId) {
    if (currentLessonId) window.history.replaceState(null, '', `#lesson=${currentLessonId}`);
    setStatus('Invalid lesson link; the current lesson and unsaved work are unchanged.', true);
    return;
  }
  if (requestedId === currentLessonId) return;
  const result = navigator.goTo(requestedId, 'hashchange');
  if (result.ok) return;
  if (currentLessonId && canAccess(currentLessonId)) window.history.replaceState(null, '', `#lesson=${currentLessonId}`);
  setStatus(`Lesson ${requestedId} is locked. Complete its prerequisites and proposal evidence first; the current lesson is unchanged.`, true);
});

const mobileNav = window.matchMedia('(max-width: 800px)');

function syncNavAccessibility() {
  const open = mobileNav.matches && document.body.classList.contains('nav-open');
  elements.sidebar.inert = mobileNav.matches && !open;
  elements.main.inert = open;
  elements.header.inert = open;
}

function closeNav(restoreFocus = false) {
  document.body.classList.remove('nav-open');
  elements.menu.setAttribute('aria-expanded', 'false');
  syncNavAccessibility();
  if (restoreFocus) elements.menu.focus();
}

function setNavOpen(open) {
  if (!open) {
    closeNav(true);
    return;
  }
  document.body.classList.add('nav-open');
  elements.menu.setAttribute('aria-expanded', 'true');
  syncNavAccessibility();
  elements.nav.querySelector('button:not(:disabled)')?.focus();
}

function applyTheme() {
  document.documentElement.dataset.theme = progress.theme;
  elements.theme.setAttribute('aria-pressed', String(progress.theme === 'dark'));
  elements.theme.textContent = progress.theme === 'dark' ? 'Light theme' : 'Dark theme';
}

function applyReviewResults(current, details) {
  if (!Array.isArray(details)) throw new Error('Review results must be an array.');
  const seenQuestions = new Set();
  for (const detail of details) {
    const questionId = detail?.questionId;
    if (typeof questionId !== 'string' || !authoritativeQuestionIds.has(questionId)) {
      throw new Error(`Unknown review question ID: ${questionId ?? '(missing)'}`);
    }
    if (typeof detail.correct !== 'boolean') throw new Error(`Review result ${questionId} requires a boolean correct flag.`);
    if (seenQuestions.has(questionId)) throw new Error(`Duplicate review result for question ${questionId}.`);
    seenQuestions.add(questionId);
    const lesson = questionLessonById.get(questionId);
    if (!canAccessLesson(lesson.id, lessons, current)) {
      throw new Error(`Review question ${questionId} is locked until its lesson prerequisites are complete.`);
    }
  }
  const next = JSON.parse(JSON.stringify(current));
  const reviewedAt = new Date();
  next.reviewQueue = addReviewItems(next.reviewQueue, details, 500);
  for (const detail of details) {
    next.reviewSchedule = reviewScheduled(next.reviewSchedule, detail.questionId, detail.correct, reviewedAt);
    next.reviewQueue = clearReviewItem(next.reviewQueue, detail.questionId, detail.correct);
  }
  return next;
}

const api = {
  course,
  lessons,
  getProgress: () => progress,
  canAccess,
  navigator,
  setStatus,
  sanitizeHtml,
  escapeHtml,
  recordAttempt(lessonId, attempt) {
    if (progressReadOnly) throw new Error('Progress is read-only until a valid backup is imported.');
    if (!canAccess(lessonId)) throw new Error(`Lesson ${lessonId} is locked until its prerequisites are complete.`);
    const { reviewResults, ...attemptEvidence } = attempt;
    let next = recordQuizAttempt(progress, lessonId, attemptEvidence, lessons.find((lesson) => lesson.id === lessonId));
    if (reviewResults) next = applyReviewResults(next, reviewResults);
    if (!persist(next)) throw lastPersistError;
    if (next.quizAttempts[lessonId]?.at(-1)?.selfAssessed === true) {
      const objectivePassed = next.quizAttempts[lessonId].at(-1).objective?.passed === true;
      setStatus(objectivePassed
        ? 'Objective completion recorded; constructed-response feedback remains formative, unverified, and excluded from the completion ratio.'
        : 'Formative self-assessment recorded; the objective ratio did not pass and self-awarded points cannot complete this lesson.', !objectivePassed);
    }
    renderSidebar();
    const recordedLesson = lessons.find((lesson) => lesson.id === lessonId);
    if (recordedLesson) renderPagination(recordedLesson);
    return progress;
  },
  recordNanoProject(projectId, evidence) {
    if (progressReadOnly) throw new Error('Progress is read-only until a valid backup is imported.');
    const spec = course.nanoProjects?.find((item) => item.id === projectId);
    if (!spec) throw new Error(`Unknown nano-project: ${projectId}`);
    const next = projectId === 'PhD'
      ? completeMilestone(progress, 'ST-NANO', evidence, spec)
      : recordNanoProjectEvidence(progress, projectId, evidence, spec);
    if (!persist(next)) throw lastPersistError;
    renderSidebar();
    return progress;
  },
  recordProposalReview(review) {
    if (progressReadOnly) throw new Error('Progress is read-only until a valid backup is imported.');
    const next = recordLocalProposalReview(progress, review, lessons);
    if (!persist(next)) throw lastPersistError;
    renderSidebar();
    return progress;
  },
  recordCaseSelection(selection) {
    if (progressReadOnly) throw new Error('Progress is read-only until a valid backup is imported.');
    const next = recordLocalCaseSelection(progress, selection, lessons);
    if (!persist(next)) throw lastPersistError;
    if (currentLessonId) {
      const lesson = lessons.find((item) => item.id === currentLessonId);
      if (lesson) renderExercise(lesson);
      if (currentLessonId === 'ST-PHD-30') renderCapstone();
    }
    return progress;
  },
  recordCapstoneResult(_capstone, scores, options) {
    if (progressReadOnly) throw new Error('Progress is read-only until a valid backup is imported.');
    if (!canAccess('ST-PHD-30')) throw new Error('Lesson 30 is locked until its prerequisites and proposal review are complete.');
    const casePanel = byId('case-selection-panel');
    if (casePanel && casePanel.dataset.caseSignature !== selectedCaseSignature(progress.selectedCase)) {
      throw new Error('Selected case changed in another tab; reopen Lesson 30 before recording capstone evidence.');
    }
    const next = recordIndependentCapstone(progress, course.capstone, scores, options);
    if (!persist(next)) throw lastPersistError;
    renderSidebar();
    return progress;
  },
  reviewResults(details) {
    if (progressReadOnly) throw new Error('Progress is read-only until a valid backup is imported.');
    const next = applyReviewResults(progress, details);
    if (!persist(next)) throw lastPersistError;
  },
  refresh() {
    renderSidebar();
    if (currentLessonId) renderLesson(currentLessonId);
  },
};

window.SystemsCourse = {
  ...api,
  registerExtension(name, renderer) {
    if (!['quiz', 'lab', 'capstone'].includes(name)) throw new Error(`Unknown extension: ${name}`);
    extensions[name] = renderer;
    if (currentLessonId) renderLesson(currentLessonId);
  },
};

elements.search.addEventListener('input', renderSidebar);
elements.theme.addEventListener('click', () => {
  if (progressReadOnly) {
    setStatus('Progress is read-only until a valid backup is imported.', true);
    return;
  }
  const next = { ...progress, theme: progress.theme === 'dark' ? 'light' : 'dark' };
  if (persist(next)) applyTheme();
});
elements.menu.addEventListener('click', () => setNavOpen(!document.body.classList.contains('nav-open')));
byId('nav-scrim').addEventListener('click', () => closeNav(true));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && document.body.classList.contains('nav-open')) {
    closeNav(true);
    return;
  }
  if (event.key !== 'Tab' || !mobileNav.matches || !document.body.classList.contains('nav-open')) return;
  const focusable = [...elements.sidebar.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href]')]
    .filter((element) => element.getClientRects().length > 0);
  const first = focusable[0];
  const last = focusable.at(-1);
  if (!first || !last) {
    event.preventDefault();
    return;
  }
  if (!elements.sidebar.contains(document.activeElement)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  } else if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});
byId('brand-link').addEventListener('click', (event) => {
  event.preventDefault();
  navigator.goTo(lessons[0].id, 'brand');
});

elements.notesButton.addEventListener('click', () => {
  const open = elements.notesPanel.hidden;
  elements.notesPanel.hidden = !open;
  elements.notesButton.setAttribute('aria-expanded', String(open));
  if (open) elements.notesText.focus();
});
byId('save-note-button').addEventListener('click', () => {
  if (!currentLessonId) return;
  if (progressReadOnly) {
    setStatus('Progress is read-only until a valid backup is imported.', true);
    return;
  }
  const next = { ...progress, notes: { ...progress.notes, [currentLessonId]: elements.notesText.value } };
  if (persist(next)) setStatus('Note saved in this browser.');
});

elements.export.addEventListener('click', () => {
  if (progressReadOnly) {
    setStatus('Export is unavailable until a valid backup is imported.', true);
    return;
  }
  let blob;
  try {
    blob = new Blob([exportProgress(progress, lessons, undefined, course.capstone, course.nanoProjects)], { type: 'application/json' });
  } catch (error) {
    setStatus(`Export rejected: ${error.message}`, true);
    return;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'systems-thinking-progress.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
  setStatus('Progress export downloaded.');
});
byId('import-button').addEventListener('click', () => byId('import-file').click());
byId('import-file').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const next = importProgress(await file.text(), lessons, course.capstone, course.nanoProjects);
    const wasReadOnly = progressReadOnly;
    progressReadOnly = false;
    let saved = false;
    try {
      saved = persist(next);
    } finally {
      if (!saved) progressReadOnly = wasReadOnly;
    }
    if (!saved) throw lastPersistError;
    elements.export.disabled = false;
    elements.export.textContent = 'Export';
    applyTheme();
    renderSidebar();
    navigator.start();
    setStatus('Progress imported and validated.');
  } catch (error) {
    setStatus(`Import rejected: ${error.message}`, true);
  } finally {
    event.target.value = '';
  }
});

elements.downloadOriginal.addEventListener('click', () => {
  let raw = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(`${STORAGE_KEY}:invalid-backup`);
  } catch (error) {
    setStatus(`Original data could not be read: ${error.message}`, true);
    return;
  }
  if (!raw) {
    setStatus('No stored original data is available to download.', true);
    return;
  }
  const blob = new Blob([raw], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'systems-thinking-progress-original.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
  setStatus('Original stored data downloaded for inspection.');
});

elements.resetProgress.addEventListener('click', () => {
  if (!window.confirm('Reset local progress and discard the invalid stored record? This cannot be undone unless you downloaded or exported a backup.')) return;
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(`${STORAGE_KEY}:invalid-backup`);
  } catch (error) {
    setStatus(`Local progress could not be reset: ${error.message}`, true);
    return;
  }
  progressReadOnly = false;
  loadedProgress = loadProgressResult(localStorage, lessons, course.capstone, course.nanoProjects);
  progress = loadedProgress.progress;
  lastPersistedRaw = null;
  elements.export.disabled = false;
  elements.export.textContent = 'Export';
  setRecoveryControls(false);
  applyTheme();
  renderSidebar();
  updateProgress();
  navigator.start();
  setStatus('Local progress was reset. You can begin again or import a valid backup.');
});

window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  syncFromStorage();
  setStatus(event.newValue === null ? 'Local progress was cleared in another tab.' : 'Progress updated from another tab.');
});

function renderGlossary(filter = '') {
  const container = byId('glossary-list');
  container.replaceChildren();
  const terms = [...new Set(lessons.flatMap((lesson) => lesson.concepts))].sort((a, b) => a.localeCompare(b));
  for (const term of terms) {
    if (filter && !term.toLowerCase().includes(filter.toLowerCase())) continue;
    const wrapper = makeElement('div', 'glossary-term');
    wrapper.append(makeElement('strong', '', term));
    const related = lessons.filter((lesson) => lesson.concepts.includes(term)).slice(0, 3).map((lesson) => lesson.title).join(' · ');
    wrapper.append(makeElement('span', '', related));
    container.append(wrapper);
  }
  if (container.children.length === 0) container.append(makeElement('p', 'helper-text', 'No terms match this filter.'));
}
byId('glossary-button').addEventListener('click', () => {
  renderGlossary();
  byId('glossary-dialog').showModal();
  byId('glossary-search').focus();
});
byId('glossary-close').addEventListener('click', () => byId('glossary-dialog').close());
byId('glossary-search').addEventListener('input', (event) => renderGlossary(event.target.value));

function renderCertificateModel() {
  try {
    const model = createCertificateModel(course, progress, {
      learnerName: byId('certificate-name').value,
      issuedAt: new Date().toISOString(),
    });
    renderCertificate(byId('certificate-root'), model);
  } catch (error) {
    setStatus(error.message, true);
  }
}

elements.certificate.addEventListener('click', () => {
  if (elements.certificate.disabled) return;
  renderCertificateModel();
  byId('certificate-dialog').showModal();
});
byId('certificate-name').addEventListener('input', renderCertificateModel);
byId('certificate-close').addEventListener('click', () => byId('certificate-dialog').close());
byId('certificate-print').addEventListener('click', () => window.print());
window.addEventListener('beforeprint', () => document.body.classList.toggle('certificate-mode', byId('certificate-dialog').open));
byId('certificate-dialog').addEventListener('close', () => document.body.classList.remove('certificate-mode'));
window.addEventListener('afterprint', () => document.body.classList.remove('certificate-mode'));

syncNavAccessibility();
mobileNav.addEventListener('change', syncNavAccessibility);
applyTheme();
renderSidebar();
const requestedHash = window.location.hash;
const initialResult = navigator.start();
if (initialResult.reason === 'fallback') {
  const requestedId = parseLessonHash(requestedHash);
  if (requestedId && requestedId !== initialResult.id) {
    setStatus(`Lesson ${requestedId} is locked. Complete its prerequisites first; opened ${initialResult.id} instead.`, true);
  }
}

if ('serviceWorker' in window.navigator && /^https?:$/.test(window.location.protocol)) {
  window.addEventListener('load', () => {
    window.navigator.serviceWorker.register('./sw.js').catch(() => setStatus('Offline cache could not be enabled.', true));
  });
}
