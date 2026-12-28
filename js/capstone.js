import { evaluateCapstone } from './capstone-shared.js';

export { evaluateCapstone } from './capstone-shared.js';

export function renderCapstoneAssessment(container, capstone, api) {
  const existing = api?.getProgress?.()?.capstoneResult ?? null;
  const heading = document.createElement('h3');
  heading.textContent = 'Self-audit before independent review';
  container.append(heading);
  const notice = document.createElement('p');
  notice.className = 'metric warning';
  notice.textContent = 'Independent human verification remains external · local records are unverified · this tool never auto-passes a dossier';
  container.append(notice);

  const scaleHeading = document.createElement('h3');
  scaleHeading.textContent = 'Shared 0–4 scale';
  const scale = document.createElement('dl');
  for (const [score, meaning] of Object.entries(capstone.rubric.scale.labels)) {
    const term = document.createElement('dt');
    term.textContent = score;
    const description = document.createElement('dd');
    description.textContent = meaning;
    scale.append(term, description);
  }
  container.append(scaleHeading, scale);

  if (capstone.dataUseRule) {
    const dataRule = document.createElement('p');
    dataRule.className = 'metric warning';
    dataRule.textContent = capstone.dataUseRule;
    container.append(dataRule);
  }

  const artifactHeading = document.createElement('h3');
  artifactHeading.textContent = 'Business and technical artifact routes';
  container.append(artifactHeading);
  for (const [route, label] of [['business', 'Business evidence'], ['technical', 'Technical evidence']]) {
    const heading = document.createElement('h4');
    heading.textContent = label;
    const list = document.createElement('ul');
    for (const artifact of capstone.artifactOptions[route]) {
      const item = document.createElement('li');
      item.textContent = artifact;
      list.append(item);
    }
    container.append(heading, list);
  }
  const common = document.createElement('p');
  common.textContent = capstone.artifactOptions.commonRequirement;
  container.append(common);

  const safetyHeading = document.createElement('h3');
  safetyHeading.textContent = 'Case-specific safety and accountability minimums';
  container.append(safetyHeading);
  for (const [caseName, minimums] of Object.entries(capstone.caseSafetyMinimums)) {
    const heading = document.createElement('h4');
    heading.textContent = caseName;
    const list = document.createElement('ul');
    for (const minimum of minimums) {
      const item = document.createElement('li');
      item.textContent = minimum;
      list.append(item);
    }
    container.append(heading, list);
  }

  const form = document.createElement('form');
  form.noValidate = true;
  form.setAttribute('aria-label', 'Capstone self-audit before independent review');
  const inputs = new Map();
  for (const criterion of capstone.rubric.criteria) {
    const field = document.createElement('div');
    field.className = 'lab-card';
    const label = document.createElement('label');
    label.htmlFor = `capstone-${criterion.id}`;
    label.textContent = `${criterion.id} · ${criterion.title}${criterion.risk ? ' (risk criterion)' : ''}`;
    const input = document.createElement('input');
    input.id = `capstone-${criterion.id}`;
    input.type = 'number';
    input.min = '0';
    input.max = '4';
    input.step = '1';
    input.required = true;
    if (existing?.scores && existing.scores[criterion.id] !== undefined) input.value = String(existing.scores[criterion.id]);
    input.setAttribute('aria-describedby', `capstone-${criterion.id}-help`);
    const help = document.createElement('p');
    help.id = `capstone-${criterion.id}-help`;
    help.className = 'helper-text';
    help.textContent = criterion.description;
    const descriptorList = document.createElement('ul');
    descriptorList.className = 'helper-text';
    for (const [score, meaning] of Object.entries(criterion.descriptors ?? {})) {
      const item = document.createElement('li');
      item.textContent = `${score}: ${meaning}`;
      descriptorList.append(item);
    }
    field.append(label, input, help, descriptorList);
    form.append(field);
    inputs.set(criterion.id, input);
  }
  const criticalLabel = document.createElement('label');
  criticalLabel.style.display = 'block';
  const critical = document.createElement('input');
  critical.type = 'checkbox';
  critical.style.width = 'auto';
  critical.checked = existing?.criticalIssue === true;
  criticalLabel.append(critical, document.createTextNode(' A critical unsafe, unlawful, or privacy-violating issue is present'));
  form.append(criticalLabel);

  const evidenceHeading = document.createElement('h3');
  evidenceHeading.textContent = 'Required review evidence (local metadata, unverified)';
  form.append(evidenceHeading);
  const evidenceNote = document.createElement('p');
  evidenceNote.className = 'helper-text';
  evidenceNote.textContent = 'Record inspectable references for the selected case, every D1–D12 dossier component, the 10-minute or equivalent defence, reviewer feedback, and revisions. These fields do not verify reviewer identity or independence.';
  form.append(evidenceNote);
  if (existing) {
    const existingNote = document.createElement('p');
    existingNote.className = 'metric warning';
    existingNote.textContent = 'Existing unverified local capstone evidence is loaded below. Updating replaces the stored local record; re-check attestation before saving changes.';
    form.append(existingNote);
  }
  const dossierInputs = new Map();
  for (const requirement of capstone.dossierRequirements) {
    const label = document.createElement('label');
    label.htmlFor = `capstone-dossier-${requirement.id}`;
    label.textContent = `${requirement.id} · ${requirement.title} artifact/reference`;
    const input = document.createElement('textarea');
    input.id = label.htmlFor;
    input.required = true;
    input.maxLength = 20000;
    input.value = existing?.dossierArtifacts?.[requirement.id] ?? '';
    form.append(label, input);
    dossierInputs.set(requirement.id, input);
  }
  const defenceLabel = document.createElement('label');
  defenceLabel.htmlFor = 'capstone-defence-artifact';
  defenceLabel.textContent = 'Defence artifact or recording reference';
  const defenceArtifact = document.createElement('textarea');
  defenceArtifact.id = defenceLabel.htmlFor;
  defenceArtifact.required = true;
  defenceArtifact.maxLength = 20000;
  defenceArtifact.value = existing?.defenceArtifact ?? '';
  const durationLabel = document.createElement('label');
  durationLabel.htmlFor = 'capstone-defence-duration';
  durationLabel.textContent = 'Defence or equivalent duration (minutes, minimum 10)';
  const defenceDuration = document.createElement('input');
  defenceDuration.id = durationLabel.htmlFor;
  defenceDuration.type = 'number';
  defenceDuration.min = '10';
  defenceDuration.max = '600';
  defenceDuration.step = 'any';
  defenceDuration.required = true;
  if (existing?.defenceDurationMinutes !== undefined) defenceDuration.value = String(existing.defenceDurationMinutes);
  form.append(defenceLabel, defenceArtifact, durationLabel, defenceDuration);
  const feedbackLabel = document.createElement('label');
  feedbackLabel.htmlFor = 'capstone-reviewer-feedback';
  feedbackLabel.textContent = 'Reviewer feedback (local, unverified metadata)';
  const reviewerFeedback = document.createElement('textarea');
  reviewerFeedback.id = feedbackLabel.htmlFor;
  reviewerFeedback.required = true;
  reviewerFeedback.maxLength = 20000;
  reviewerFeedback.value = existing?.reviewerFeedback ?? '';
  const revisionLabel = document.createElement('label');
  revisionLabel.htmlFor = 'capstone-revision-log';
  revisionLabel.textContent = 'Revision log and decision rationale';
  const revisionLog = document.createElement('textarea');
  revisionLog.id = revisionLabel.htmlFor;
  revisionLog.required = true;
  revisionLog.maxLength = 20000;
  revisionLog.value = existing?.revisionLog ?? '';
  form.append(feedbackLabel, reviewerFeedback, revisionLabel, revisionLog);

  const reviewerLabel = document.createElement('label');
  reviewerLabel.htmlFor = 'capstone-reviewer';
  reviewerLabel.textContent = 'Reviewer name/metadata (local, unverified)';
  const reviewer = document.createElement('input');
  reviewer.id = 'capstone-reviewer';
  reviewer.type = 'text';
  reviewer.maxLength = 80;
  reviewer.autocomplete = 'name';
  if (existing?.reviewer) reviewer.value = existing.reviewer;
  form.append(reviewerLabel, reviewer);

  const attestationLabel = document.createElement('label');
  attestationLabel.style.display = 'block';
  const attestation = document.createElement('input');
  attestation.id = 'capstone-attestation';
  attestation.type = 'checkbox';
  attestation.style.width = 'auto';
  attestationLabel.append(attestation, document.createTextNode(' I attest that this is a local review record. I understand it is unverified and is not proof of independent human identity, review, or approval.'));
  form.append(attestationLabel);

  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.textContent = 'Calculate self-audit (not a grade)';
  const recordReview = document.createElement('button');
  recordReview.id = 'capstone-record-review';
  recordReview.type = 'button';
  recordReview.className = 'secondary';
  recordReview.textContent = existing ? 'Update local review evidence (unverified)' : 'Record local review evidence (unverified)';
  const output = document.createElement('div');
  output.className = 'lab-output';
  output.setAttribute('role', 'status');
  output.setAttribute('aria-live', 'polite');
  form.append(submit, recordReview, output);

  const calculate = () => {
    const scores = {};
    for (const [id, input] of inputs) {
      const raw = String(input.value).trim();
      if (raw === '' || !Number.isInteger(Number(raw))) throw new Error(`${id} score is required as an integer from 0 to 4.`);
      scores[id] = Number(raw);
    }
    const result = evaluateCapstone(capstone, scores, { criticalIssue: critical.checked });
    return { scores, result };
  };
  const messagesFor = (result) => [
    `Self-audit total: ${result.total}/${result.maximumTotal}`,
    `No zero: ${result.noZero ? 'yes' : 'no'}`,
    `Risk criterion: ${result.riskScore}/4 (minimum ${capstone.rubric.passRule.minimumRiskScore})`,
  ];
  const showResult = (result, messages) => {
    output.classList.toggle('warning', !result.passed);
    output.textContent = [...messages, ...result.reasons].join('\n');
  };
  const showError = (error) => {
    output.classList.add('warning');
    output.textContent = error.message;
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    try {
      const { result } = calculate();
      showResult(result, [
        ...messagesFor(result),
        result.passed ? 'Eligible to request independent review; this is not a pass.' : 'Revision required before independent review.',
      ]);
    } catch (error) {
      showError(error);
    }
  });

  recordReview.addEventListener('click', () => {
    try {
      const { scores, result } = calculate();
      if (!result.passed) {
        showResult(result, [...messagesFor(result), 'Revision required before independent review.']);
        return;
      }
      if (!attestation.checked) throw new Error('Local reviewer attestation is required.');
      api.recordCapstoneResult(capstone, scores, {
        reviewer: reviewer.value,
        reviewedAt: new Date().toISOString(),
        criticalIssue: critical.checked,
        dossierArtifacts: Object.fromEntries([...dossierInputs].map(([id, input]) => [id, input.value])),
        defenceArtifact: defenceArtifact.value,
        defenceDurationMinutes: Number(defenceDuration.value),
        reviewerFeedback: reviewerFeedback.value,
        revisionLog: revisionLog.value,
        localAttestation: attestation.checked,
        attestationStatus: 'unverified-local',
        independentVerification: 'external-required',
      });
      showResult(result, [...messagesFor(result), 'Local capstone review evidence recorded as unverified. Independent human verification remains external; this is separate from the ordinary lesson quiz and self-audit.']);
    } catch (error) {
      showError(error);
    }
  });
  container.append(form);
}

if (globalThis.SystemsCourse) {
  globalThis.SystemsCourse.registerExtension('capstone', renderCapstoneAssessment);
}
