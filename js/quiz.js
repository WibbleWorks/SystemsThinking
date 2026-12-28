import { addReviewItems, clearReviewItem } from './progress.js';
import { getReviewIds } from './study-tools.js';

export { addReviewItems, clearReviewItem };

export function shuffle(items, rng = Math.random) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const value = rng();
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value >= 1) {
      throw new Error('Random value must be in the range [0, 1).');
    }
    const other = Math.floor(value * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

export function sampleQuestions(bank, count = 5, rng = Math.random) {
  if (!Number.isInteger(count) || count < 0 || count > bank.length) {
    throw new Error(`Sample count must be between 0 and ${bank.length}.`);
  }
  return shuffle(bank, rng).slice(0, count);
}

export function createQuiz(lesson, rng = Math.random) {
  const objectiveBank = lesson.quiz.questions.filter((question) => question.type !== 'constructed-response');
  const formativeQuestions = lesson.quiz.questions.filter((question) => question.type === 'constructed-response');
  if (objectiveBank.length < lesson.quiz.sampleSize) {
    throw new Error(`Lesson ${lesson.id} needs at least ${lesson.quiz.sampleSize} objective questions for scored sampling.`);
  }
  const questions = sampleQuestions(objectiveBank, lesson.quiz.sampleSize, rng);
  return {
    lessonId: lesson.id,
    passingScore: lesson.quiz.passingScore,
    questions: questions.map((question) => ({
      ...question,
      options: question.options ? shuffle(question.options, rng) : undefined,
    })),
    formativeQuestions,
  };
}

function exactSet(actual, expected) {
  if (!Array.isArray(actual) || actual.length !== expected.length) return false;
  const actualSet = new Set(actual);
  return actualSet.size === expected.length && expected.every((item) => actualSet.has(item));
}

export function scoreQuestion(question, response) {
  const base = { earned: 0, possible: 1, correct: false, selfAssessed: false, explanation: question.explanation };
  if (question.type === 'multiple-choice') {
    const correct = typeof response === 'string' && question.correctOptionIds.includes(response);
    return { ...base, earned: correct ? 1 : 0, correct };
  }
  if (question.type === 'multi-select') {
    const correct = exactSet(response, question.correctOptionIds);
    return { ...base, earned: correct ? 1 : 0, correct };
  }
  if (question.type === 'ordering') {
    const correct = Array.isArray(response) && response.length === question.correctOrder.length && response.every((value, index) => value === question.correctOrder[index]);
    return { ...base, earned: correct ? 1 : 0, correct };
  }
  if (question.type === 'numeric') {
    const value = typeof response === 'number' ? response : Number(response);
    const correct = response !== null && response !== '' && Number.isFinite(value) && Math.abs(value - question.answer) <= question.tolerance;
    return { ...base, earned: correct ? 1 : 0, correct };
  }
  if (question.type === 'constructed-response') {
    const possible = question.rubric.reduce((total, criterion) => total + criterion.points, 0);
    const answer = response && typeof response === 'object' ? response : {};
    const text = typeof answer.response === 'string' ? answer.response.trim() : '';
    const criteria = Array.isArray(answer.criteria) ? answer.criteria : [];
    const earned = text.length === 0 ? 0 : question.rubric.reduce((total, criterion, index) => total + (criteria[index] === true ? criterion.points : 0), 0);
    return {
      earned,
      possible,
      correct: earned === possible,
      selfAssessed: true,
      explanation: question.explanation,
    };
  }
  throw new Error(`Unsupported question type: ${question.type}`);
}

function summarizeDetails(details, passingScore) {
  const earned = details.reduce((total, detail) => total + detail.earned, 0);
  const possible = details.reduce((total, detail) => total + detail.possible, 0);
  const score = possible === 0 ? 0 : Math.round((earned / possible) * 100);
  const conceptScores = {};
  for (const detail of details) {
    const current = conceptScores[detail.concept] ?? { earned: 0, possible: 0, percent: 0 };
    current.earned += detail.earned;
    current.possible += detail.possible;
    conceptScores[detail.concept] = current;
  }
  for (const score of Object.values(conceptScores)) score.percent = score.possible === 0 ? 0 : Math.round((score.earned / score.possible) * 100);
  return {
    earned,
    possible,
    score,
    passed: possible > 0 && (earned / possible) * 100 >= passingScore,
    conceptScores,
  };
}

export function scoreAttempt(lesson, responses, questions = lesson.quiz.questions) {
  const details = questions.map((question) => {
    const result = scoreQuestion(question, responses[question.id]);
    return { questionId: question.id, concept: question.concept, question: question.question, modelAnswer: question.modelAnswer, ...result };
  });
  const overall = summarizeDetails(details, lesson.quiz.passingScore);
  const objective = summarizeDetails(details.filter((detail) => !detail.selfAssessed), lesson.quiz.passingScore);
  const formativeSummary = summarizeDetails(details.filter((detail) => detail.selfAssessed), lesson.quiz.passingScore);
  const formative = {
    earned: formativeSummary.earned,
    possible: formativeSummary.possible,
    score: formativeSummary.score,
    conceptScores: formativeSummary.conceptScores,
  };
  return {
    earned: overall.earned,
    possible: overall.possible,
    percent: overall.score,
    passed: overall.passed,
    selfAssessed: details.some((detail) => detail.selfAssessed),
    conceptScores: overall.conceptScores,
    objective,
    formative,
    details,
  };
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function labeledInput(labelText, input) {
  const label = element('label');
  label.append(input, element('span', '', labelText));
  return label;
}

function renderQuestion(question, orderingState, className = 'quiz-question') {
  const fieldset = element('fieldset', className);
  fieldset.dataset.questionId = question.id;
  fieldset.append(element('legend', '', question.question));
  fieldset.append(element('p', 'helper-text', `${question.cognitiveLevel} · ${question.concept} · ${question.difficulty}`));

  if (question.type === 'multiple-choice' || question.type === 'multi-select') {
    const inputType = question.type === 'multiple-choice' ? 'radio' : 'checkbox';
    for (const option of question.options) {
      const input = document.createElement('input');
      input.type = inputType;
      input.name = `${question.id}-${inputType}`;
      input.value = option.id;
      input.id = `${question.id}-${option.id}`;
      const label = element('label', 'option-label');
      label.htmlFor = input.id;
      label.append(input, element('span', '', option.text));
      fieldset.append(label);
    }
  } else if (question.type === 'ordering') {
    const state = orderingState[question.id] ?? question.options.map((option) => option.id);
    orderingState[question.id] = state;
    const list = element('ol', 'ordering-list');
    list.dataset.questionId = question.id;
    list.tabIndex = -1;
    state.forEach((optionId, index) => {
      const option = question.options.find((item) => item.id === optionId);
      const item = element('li', 'ordering-item');
      item.dataset.optionId = optionId;
      item.append(element('span', '', option.text));
      const up = element('button', 'secondary', 'Up');
      up.id = `${question.id}-${optionId}-up`;
      up.type = 'button';
      up.setAttribute('aria-label', `Move ${option.text} up`);
      up.disabled = index === 0;
      up.addEventListener('click', () => {
        [state[index - 1], state[index]] = [state[index], state[index - 1]];
        renderOrderingList(list, question, state, orderingState);
        restoreOrderingFocus(question.id, optionId, 'up');
      });
      const down = element('button', 'secondary', 'Down');
      down.id = `${question.id}-${optionId}-down`;
      down.type = 'button';
      down.setAttribute('aria-label', `Move ${option.text} down`);
      down.disabled = index === state.length - 1;
      down.addEventListener('click', () => {
        [state[index + 1], state[index]] = [state[index], state[index + 1]];
        renderOrderingList(list, question, state, orderingState);
        restoreOrderingFocus(question.id, optionId, 'down');
      });
      item.append(up, down);
      list.append(item);
    });
    fieldset.append(list);
  } else if (question.type === 'numeric') {
    const input = document.createElement('input');
    input.type = 'number';
    input.step = 'any';
    input.id = `${question.id}-answer`;
    input.name = question.id;
    input.setAttribute('aria-label', `${question.question} Answer in ${question.unit}`);
    fieldset.append(element('label', '', `Answer in ${question.unit}`), input);
    fieldset.querySelector('label').htmlFor = input.id;
  } else if (question.type === 'constructed-response') {
    fieldset.append(element('p', 'metric warning', 'Formative self-assessment · not an independent grade'));
    const textarea = document.createElement('textarea');
    textarea.id = `${question.id}-response`;
    textarea.name = `${question.id}-response`;
    textarea.rows = 5;
    textarea.maxLength = 5000;
    const label = element('label', '', 'Your response');
    label.htmlFor = textarea.id;
    fieldset.append(label, textarea);
    question.rubric.forEach((criterion, index) => {
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.name = `${question.id}-rubric-${index}`;
      checkbox.id = `${question.id}-rubric-${index}`;
      const label = element('label', 'option-label');
      label.htmlFor = checkbox.id;
      label.append(checkbox, element('span', '', `Self-check: ${criterion.criterion} (${criterion.points} point${criterion.points === 1 ? '' : 's'})`));
      fieldset.append(label);
    });
  }
  return fieldset;
}

export function restoreOrderingFocus(questionId, optionId, direction) {
  const target = document.getElementById(`${questionId}-${optionId}-${direction}`);
  if (target && !target.disabled) {
    target.focus();
    return;
  }
  const alternative = direction === 'up' ? 'down' : 'up';
  const alternativeButton = document.getElementById(`${questionId}-${optionId}-${alternative}`);
  if (alternativeButton && !alternativeButton.disabled) {
    alternativeButton.focus();
    return;
  }
  const list = document.querySelector(`.ordering-list[data-question-id="${questionId}"]`);
  if (list) {
    list.tabIndex = -1;
    list.focus();
  }
}

function renderOrderingList(list, question, state, orderingState) {
  const fieldset = list.closest('fieldset');
  const replacement = renderQuestion(question, orderingState);
  fieldset.replaceWith(replacement);
}

function collectResponses(form, questions, orderingState) {
  const responses = {};
  for (const question of questions) {
    if (question.type === 'multiple-choice') {
      responses[question.id] = form.querySelector(`input[name="${question.id}-radio"]:checked`)?.value ?? null;
    } else if (question.type === 'multi-select') {
      responses[question.id] = [...form.querySelectorAll(`input[name="${question.id}-checkbox"]:checked`)].map((input) => input.value);
    } else if (question.type === 'ordering') {
      responses[question.id] = [...orderingState[question.id]];
    } else if (question.type === 'numeric') {
      const input = form.querySelector(`#${CSS.escape(question.id)}-answer`);
      responses[question.id] = input.value === '' ? null : Number(input.value);
    } else if (question.type === 'constructed-response') {
      responses[question.id] = {
        response: form.querySelector(`#${CSS.escape(question.id)}-response`).value,
        criteria: question.rubric.map((_, index) => form.querySelector(`#${CSS.escape(question.id)}-rubric-${index}`).checked),
      };
    }
  }
  return responses;
}

function renderResult(container, lesson, questions, result, { record, mode, api, onRetry, formativeDetails = [] }) {
  container.replaceChildren();
  const completion = result.objective ?? {
    earned: result.earned,
    possible: result.possible,
    score: result.percent,
    passed: result.passed,
  };
  const summary = element('div', `lab-output${record ? (completion.passed ? '' : ' warning') : ''}`);
  summary.setAttribute('role', 'status');
  summary.setAttribute('aria-live', 'polite');
  if (record) {
    summary.append(element('h3', '', `${completion.score}% · ${completion.passed ? 'Pass' : 'Not yet passed'}`));
    summary.append(element('p', '', `${completion.earned} / ${completion.possible} objective points · ${lesson.quiz.passingScore}% required for completion`));
  } else {
    const label = mode === 'targeted' ? 'Formative check · not recorded' : 'Review complete · not recorded';
    summary.append(element('h3', '', `${result.percent}% · ${label}`));
    summary.append(element('p', '', `${result.earned} / ${result.possible} points · formative feedback only; this does not complete the lesson`));
  }
  if (result.selfAssessed) {
    const formative = result.formative ?? { earned: 0, possible: 0, score: 0 };
    summary.append(element('p', 'metric warning', `Formative self-assessment: ${formative.earned} / ${formative.possible} points (${formative.score}%) · excluded from completion · not an independent grade`));
    summary.append(element('p', 'helper-text', `Overall formative total including self-assessment: ${result.earned} / ${result.possible} (${result.percent}%)`));
  }
  container.append(summary);

  if (formativeDetails.length > 0) {
    const formativeSection = element('section', 'formative-extended');
    formativeSection.append(element('h3', '', 'Formative extended response — not scored'));
    formativeSection.append(element('p', 'helper-text', 'Self-assessment feedback only; constructed responses are excluded from scored questions and lesson completion.'));
    for (const detail of formativeDetails) {
      const card = element('section', 'lab-card');
      card.append(element('h3', '', detail.question));
      card.append(element('p', 'metric', `Self-assessment: ${detail.earned} / ${detail.possible} · not scored`));
      card.append(element('p', '', detail.explanation));
      if (detail.modelAnswer) {
        const model = element('details');
        model.append(element('summary', '', 'Compare with the model answer'));
        model.append(element('p', '', detail.modelAnswer));
        card.append(model);
      }
      formativeSection.append(card);
    }
    container.append(formativeSection);
  }

  for (const detail of result.details) {
    const card = element('section', 'lab-card');
    card.append(element('h3', '', detail.question));
    card.append(element('p', 'metric', detail.correct ? 'Correct' : 'Review needed'));
    card.append(element('p', '', detail.explanation));
    if (detail.modelAnswer) {
      const model = element('details');
      model.append(element('summary', '', 'Compare with the model answer'));
      model.append(element('p', '', detail.modelAnswer));
      card.append(model);
    }
    container.append(card);
  }
  const retry = element('button', '', record ? 'Try another sample' : 'Back to lesson');
  retry.type = 'button';
  retry.addEventListener('click', onRetry);
  container.append(retry);
}

function renderForm(container, lesson, questions, { record, mode, api, formativeQuestions = [] }) {
  const orderingState = {};
  const form = element('form', 'quiz-form');
  const ariaLabel = record ? `${lesson.title} knowledge check` : mode === 'targeted' ? 'Targeted formative check' : 'Missed-question review';
  form.setAttribute('aria-label', ariaLabel);
  for (const question of questions) form.append(renderQuestion(question, orderingState));
  if (formativeQuestions.length > 0) {
    const formativeSection = element('section', 'formative-extended');
    formativeSection.append(element('h2', '', 'Formative extended response — not scored'));
    formativeSection.append(element('p', 'helper-text', 'Constructed responses are self-assessment practice only; they do not affect scored questions, pass marks, or lesson completion.'));
    for (const question of formativeQuestions) formativeSection.append(renderQuestion(question, orderingState, 'formative-question'));
    form.append(formativeSection);
  }
  const submit = element('button', '', record ? 'Submit answers' : mode === 'targeted' ? 'Check answers' : 'Check review answers');
  submit.type = 'submit';
  form.append(submit);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const responses = collectResponses(form, [...questions, ...formativeQuestions], orderingState);
    const result = scoreAttempt(lesson, responses, questions);
    const formativeDetails = formativeQuestions.map((question) => ({
      questionId: question.id,
      concept: question.concept,
      question: question.question,
      modelAnswer: question.modelAnswer,
      ...scoreQuestion(question, responses[question.id]),
    }));
    try {
      if (record) {
        api.recordAttempt(lesson.id, {
          passed: result.passed,
          score: result.percent,
          earned: result.earned,
          possible: result.possible,
          completedAt: new Date().toISOString(),
          questionIds: questions.map((question) => question.id),
          conceptScores: result.conceptScores,
          selfAssessed: result.selfAssessed,
          objective: result.objective,
          reviewResults: result.details,
        });
      } else {
        api.reviewResults(result.details);
      }
    } catch (error) {
      api.setStatus(error.message, true);
      return;
    }
    renderResult(container, lesson, questions, result, {
      record,
      mode,
      api,
      formativeDetails,
      onRetry: () => {
        const returnLesson = record ? lesson : api.lessons.find((item) => item.id === api.getProgress().currentLessonId) ?? lesson;
        renderQuiz(container, returnLesson, api);
      },
    });
    container.scrollIntoView({ block: 'start' });
  });
  container.replaceChildren(form);
}

export function renderQuiz(container, lesson, api, options = {}) {
  container.replaceChildren();
  const targeted = options.questionIds !== undefined;
  const intro = element('div', 'quiz-intro');
  if (targeted) {
    intro.append(element('p', '', `${options.questionIds.length} targeted question${options.questionIds.length === 1 ? '' : 's'} · formative practice only · not recorded toward completion`));
  } else {
    intro.append(element('p', '', `${lesson.quiz.questions.length} questions in the bank · ${lesson.quiz.sampleSize} objective questions sampled · ${lesson.quiz.passingScore}% required to complete this lesson`));
    if (lesson.quiz.questions.some((question) => question.type === 'constructed-response')) {
      intro.append(element('p', 'helper-text', 'Constructed-response prompts are presented separately as formative self-assessment and are excluded from scored sampling and completion.'));
    }
  }
  const progress = api.getProgress();
  const reviewIds = getReviewIds(progress);
  if (reviewIds.length > 0) intro.append(element('p', 'helper-text', `${reviewIds.length} question${reviewIds.length === 1 ? '' : 's'} due for review (review practice is not recorded toward completion).`));
  const start = element('button', '', targeted ? 'Start targeted formative check' : 'Start knowledge check');
  start.type = 'button';
  start.addEventListener('click', () => {
    let questions;
    let formativeQuestions = [];
    if (targeted) {
      if (!Array.isArray(options.questionIds) || options.questionIds.length === 0 || new Set(options.questionIds).size !== options.questionIds.length) {
        throw new Error('Targeted formative quizzes require unique question IDs.');
      }
      questions = options.questionIds.map((id) => lesson.quiz.questions.find((question) => question.id === id)).filter(Boolean);
      if (questions.length !== options.questionIds.length) throw new Error('Unknown question ID in targeted quiz.');
      questions = questions.map((question) => ({
        ...question,
        options: question.options ? shuffle(question.options) : undefined,
      }));
    } else {
      const quiz = createQuiz(lesson);
      questions = quiz.questions;
      formativeQuestions = quiz.formativeQuestions;
    }
    renderForm(container, lesson, questions, { record: !targeted, mode: targeted ? 'targeted' : 'lesson', api, formativeQuestions });
  });
  intro.append(start);
  if (reviewIds.length > 0) {
    const review = element('button', 'secondary', 'Review missed questions');
    review.type = 'button';
    review.addEventListener('click', () => {
      const bank = api.lessons.flatMap((item) => item.quiz.questions);
      const questions = reviewIds.map((id) => bank.find((question) => question.id === id)).filter(Boolean);
      if (questions.length === 0) {
        api.setStatus('No valid missed questions remain in the queue.');
        return;
      }
      const reviewLesson = { ...lesson, id: 'review', quiz: { ...lesson.quiz, questions } };
      const reviewQuestions = questions.slice(0, 5).map((question) => ({
        ...question,
        options: question.options ? shuffle(question.options) : undefined,
      }));
      renderForm(container, reviewLesson, reviewQuestions, { record: false, mode: 'review', api });
    });
    intro.append(review);
  }
  container.append(intro);
}

if (globalThis.SystemsCourse) {
  globalThis.SystemsCourse.registerExtension('quiz', renderQuiz);
}
