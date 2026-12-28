import { readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const LEVEL_PASSING_SCORES = Object.freeze({
  101: 60,
  201: 70,
  301: 75,
  401: 80,
  PhD: 80,
});
const LEVEL_ORDER = ['101', '201', '301', '401', 'PhD'];
const NANO_PROJECT_MILESTONE = 'ST-NANO';
const NANO_PROJECT_LESSON = 'ST-PHD-29';
const QUESTION_TYPES = new Set([
  'multiple-choice',
  'multi-select',
  'ordering',
  'numeric',
  'constructed-response',
]);
const COGNITIVE_LEVELS = new Set([
  'recall',
  'application',
  'analysis',
  'failure',
  'artifact',
  'numeric',
]);

export const APPROVED_LESSONS = Object.freeze([
  Object.freeze({ id: 'ST-101-01', level: '101', number: 1, title: 'Seeing Systems Rather Than Events', minutes: 30, prerequisites: [], labType: 'systems-events', questions: 9 }),
  Object.freeze({ id: 'ST-101-02', level: '101', number: 2, title: 'Elements, Interconnections, and Purposes', minutes: 35, prerequisites: ['ST-101-01'], labType: 'elements-purposes', questions: 9 }),
  Object.freeze({ id: 'ST-101-03', level: '101', number: 3, title: 'Boundaries, Stakeholders, and Perspectives', minutes: 35, prerequisites: ['ST-101-02'], labType: 'boundary-stakeholders', questions: 9 }),
  Object.freeze({ id: 'ST-101-04', level: '101', number: 4, title: 'Stocks, Flows, Feedback, and Delays', minutes: 40, prerequisites: ['ST-101-03'], labType: 'stocks-flows', questions: 9 }),
  Object.freeze({ id: 'ST-101-05', level: '101', number: 5, title: 'Complicated vs Complex Problems', minutes: 35, prerequisites: ['ST-101-04'], labType: 'complexity-probe', questions: 9 }),
  Object.freeze({ id: 'ST-101-06', level: '101', number: 6, title: 'From Symptoms to a Systemic Problem Statement', minutes: 40, prerequisites: ['ST-101-05'], labType: 'problem-statement', questions: 9 }),
  Object.freeze({ id: 'ST-201-07', level: '201', number: 7, title: 'Causal-Loop Diagrams', minutes: 40, prerequisites: ['ST-101-06'], labType: 'cld-builder', questions: 9 }),
  Object.freeze({ id: 'ST-201-08', level: '201', number: 8, title: 'System Archetypes and Leverage Points', minutes: 45, prerequisites: ['ST-201-07'], labType: 'archetype-leverage', questions: 9 }),
  Object.freeze({ id: 'ST-201-09', level: '201', number: 9, title: 'Rich Pictures and Systems Mapping Workshops', minutes: 40, prerequisites: ['ST-201-08'], labType: 'rich-picture', questions: 9 }),
  Object.freeze({ id: 'ST-201-10', level: '201', number: 10, title: 'Business and Technical Requirements as a Connected System', minutes: 45, prerequisites: ['ST-201-09'], labType: 'requirements-trace', questions: 9 }),
  Object.freeze({ id: 'ST-201-11', level: '201', number: 11, title: 'Divergent Options Building', minutes: 40, prerequisites: ['ST-201-10'], labType: 'options-longlist', questions: 9 }),
  Object.freeze({ id: 'ST-201-12', level: '201', number: 12, title: 'Representing Options: Strategy, Service, and Architecture Cards', minutes: 45, prerequisites: ['ST-201-11'], labType: 'option-cards', questions: 9 }),
  Object.freeze({ id: 'ST-301-13', level: '301', number: 13, title: 'Evaluating Options Under Uncertainty and Real Options', minutes: 45, prerequisites: ['ST-201-12'], labType: 'scenario-options', questions: 9 }),
  Object.freeze({ id: 'ST-301-14', level: '301', number: 14, title: 'Wardley Mapping: Value Chains, Evolution, and Gameplay', minutes: 50, prerequisites: ['ST-301-13'], labType: 'wardley-map', questions: 10 }),
  Object.freeze({ id: 'ST-301-15', level: '301', number: 15, title: 'Market and Category Positioning', minutes: 40, prerequisites: ['ST-301-14'], labType: 'positioning-canvas', questions: 9 }),
  Object.freeze({ id: 'ST-301-16', level: '301', number: 16, title: 'Value Propositions, Business Models, and Unit Economics', minutes: 45, prerequisites: ['ST-301-15'], labType: 'unit-economics', questions: 9 }),
  Object.freeze({ id: 'ST-301-17', level: '301', number: 17, title: 'Service Blueprints and Socio-Technical Architecture', minutes: 45, prerequisites: ['ST-301-16'], labType: 'service-blueprint', questions: 9 }),
  Object.freeze({ id: 'ST-301-18', level: '301', number: 18, title: 'Pre-Mortems and Early Negative-Outcome Planning', minutes: 45, prerequisites: ['ST-301-17'], labType: 'premortem-register', questions: 9 }),
  Object.freeze({ id: 'ST-401-19', level: '401', number: 19, title: 'Controls, Safety Cases, and Graceful Degradation', minutes: 45, prerequisites: ['ST-301-18'], labType: 'safety-case', questions: 9 }),
  Object.freeze({ id: 'ST-401-20', level: '401', number: 20, title: 'Metrics, Leading Indicators, and Feedback Governance', minutes: 40, prerequisites: ['ST-401-19'], labType: 'metrics-governance', questions: 9 }),
  Object.freeze({ id: 'ST-401-21', level: '401', number: 21, title: 'Organisational Systems, Incentives, and Team Design', minutes: 45, prerequisites: ['ST-401-20'], labType: 'incentive-map', questions: 9 }),
  Object.freeze({ id: 'ST-401-22', level: '401', number: 22, title: 'Adoption, Change, Policy, and Operating Models', minutes: 45, prerequisites: ['ST-401-21'], labType: 'adoption-plan', questions: 9 }),
  Object.freeze({ id: 'ST-401-23', level: '401', number: 23, title: 'Roadmapping from Novel Solution to Commodity', minutes: 50, prerequisites: ['ST-401-22'], labType: 'evolution-roadmap', questions: 9 }),
  Object.freeze({ id: 'ST-401-24', level: '401', number: 24, title: 'Portfolio Choices: Build, Buy, Partner, or Sunset', minutes: 45, prerequisites: ['ST-401-23'], labType: 'portfolio-decision', questions: 9 }),
  Object.freeze({ id: 'ST-PHD-25', level: 'PhD', number: 25, title: 'Research Methods and Evidence in Systems Inquiry', minutes: 40, prerequisites: ['ST-401-24'], labType: 'evidence-plan', questions: 9 }),
  Object.freeze({ id: 'ST-PHD-26', level: 'PhD', number: 26, title: 'Simulation, System Dynamics, and Model Limits', minutes: 45, prerequisites: ['ST-PHD-25'], labType: 'model-simulation', questions: 9 }),
  Object.freeze({ id: 'ST-PHD-27', level: 'PhD', number: 27, title: 'Anticipatory Governance and Negative Externalities', minutes: 40, prerequisites: ['ST-PHD-26'], labType: 'externality-governance', questions: 9 }),
  Object.freeze({ id: 'ST-PHD-28', level: 'PhD', number: 28, title: 'Standards, Platforms, and the Economics of Commoditisation', minutes: 40, prerequisites: ['ST-PHD-27'], labType: 'standards-platform', questions: 9 }),
  Object.freeze({ id: 'ST-PHD-29', level: 'PhD', number: 29, title: 'Capstone Design Studio and Proposal Defence', minutes: 45, prerequisites: ['ST-PHD-28', 'ST-NANO'], labType: 'proposal-defence', questions: 9 }),
  Object.freeze({ id: 'ST-PHD-30', level: 'PhD', number: 30, title: 'Independent Capstone: System Strategy and Design Dossier', minutes: 210, prerequisites: ['ST-PHD-29'], labType: 'capstone-dossier', questions: 10 }),
]);

const LESSON_FIELDS = [
  'id',
  'number',
  'level',
  'title',
  'subtitle',
  'estimatedMinutes',
  'difficulty',
  'prerequisites',
  'outcomes',
  'concepts',
  'openingExample',
  'businessLens',
  'technicalLens',
  'content',
  'workedExample',
  'exercise',
  'misconception',
  'failureModes',
  'lab',
  'quiz',
  'sources',
  'evidenceOptions',
  'artifactPrerequisites',
  'outcomeAssessment',
  'casePacks',
];
const QUESTION_FIELDS = [
  'id',
  'type',
  'cognitiveLevel',
  'question',
  'explanation',
  'difficulty',
  'concept',
];
const QUESTION_OPTIONAL_FIELDS = [
  'options',
  'correctOptionIds',
  'correctOrder',
  'answer',
  'tolerance',
  'unit',
  'modelAnswer',
  'rubric',
];

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasOwn(value, key) {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function addError(errors, path, message) {
  errors.push(`${path}: ${message}`);
}

function requireFields(value, fields, path, errors) {
  if (!isObject(value)) {
    addError(errors, path, 'expected an object.');
    return false;
  }

  for (const field of fields) {
    if (!hasOwn(value, field)) {
      addError(errors, path, `missing required field "${field}".`);
    }
  }
  return true;
}

function rejectUnknownFields(value, allowedFields, path, errors) {
  if (!isObject(value)) return;
  const allowed = new Set(allowedFields);
  for (const field of Object.keys(value)) {
    if (!allowed.has(field)) {
      addError(errors, path, `unknown field "${field}".`);
    }
  }
}

function checkString(value, path, errors) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    addError(errors, path, 'expected a non-empty string.');
    return false;
  }
  return true;
}

function checkStringArray(value, path, errors, { min = 0, max = null, label = 'items' } = {}) {
  if (!Array.isArray(value)) {
    addError(errors, path, 'expected an array.');
    return false;
  }

  if (value.length < min || (max !== null && value.length > max)) {
    const expectation = max === null ? `at least ${min}` : `${min}–${max}`;
    addError(errors, path, `expected ${expectation} ${label}; received ${value.length}.`);
  }

  value.forEach((item, index) => checkString(item, `${path}[${index}]`, errors));
  return true;
}

function checkUniqueStrings(value, path, errors) {
  if (!Array.isArray(value)) return;
  const seen = new Set();
  value.forEach((item, index) => {
    if (typeof item !== 'string') return;
    if (seen.has(item)) {
      addError(errors, `${path}[${index}]`, `duplicate value "${item}".`);
    }
    seen.add(item);
  });
}

function checkOptions(value, path, errors) {
  if (!Array.isArray(value)) {
    addError(errors, path, 'expected an array of options.');
    return new Set();
  }
  if (value.length < 2) {
    addError(errors, path, `expected at least 2 options; received ${value.length}.`);
  }

  const optionIds = new Set();
  value.forEach((option, index) => {
    const optionPath = `${path}[${index}]`;
    if (!requireFields(option, ['id', 'text'], optionPath, errors)) return;
    rejectUnknownFields(option, ['id', 'text'], optionPath, errors);
    if (checkString(option.id, `${optionPath}.id`, errors)) {
      if (optionIds.has(option.id)) {
        addError(errors, `${optionPath}.id`, `duplicate option id "${option.id}".`);
      }
      optionIds.add(option.id);
    }
    if (hasOwn(option, 'text')) checkString(option.text, `${optionPath}.text`, errors);
  });
  return optionIds;
}

function checkCorrectOptions(question, path, optionIds, minimum, maximum, errors) {
  const correctPath = `${path}.correctOptionIds`;
  if (!hasOwn(question, 'correctOptionIds') || !Array.isArray(question.correctOptionIds)) return;

  const count = question.correctOptionIds.length;
  if ((minimum === 1 && maximum === 1 && count !== 1) || count < minimum || (maximum !== null && count > maximum)) {
    const expectation = minimum === 1 && maximum === 1
      ? 'exactly one'
      : `at least ${minimum === 2 ? 'two' : minimum}`;
    addError(errors, correctPath, `${question.type} requires ${expectation} correct option(s); received ${count}.`);
  }

  question.correctOptionIds.forEach((optionId, index) => {
    if (typeof optionId === 'string' && optionIds.size > 0 && !optionIds.has(optionId)) {
      addError(errors, `${correctPath}[${index}]`, `unknown option id "${optionId}".`);
    }
  });
}

function checkOrdering(question, path, optionIds, errors) {
  if (!hasOwn(question, 'correctOrder') || !Array.isArray(question.correctOrder)) return;
  const orderPath = `${path}.correctOrder`;
  const order = question.correctOrder;
  const isPermutation = optionIds.size === order.length
    && new Set(order).size === order.length
    && order.every((optionId) => optionIds.has(optionId));
  if (!isPermutation) {
    addError(errors, orderPath, 'correctOrder must be a permutation of every option id exactly once.');
  }
}

function checkRubric(value, path, errors) {
  if (!Array.isArray(value)) {
    addError(errors, path, 'expected an array of rubric criteria.');
    return;
  }
  if (value.length < 1) {
    addError(errors, path, 'constructed-response requires at least one rubric criterion.');
  }

  value.forEach((criterion, index) => {
    const criterionPath = `${path}[${index}]`;
    if (!requireFields(criterion, ['criterion', 'points'], criterionPath, errors)) return;
    rejectUnknownFields(criterion, ['criterion', 'points'], criterionPath, errors);
    if (hasOwn(criterion, 'criterion')) {
      checkString(criterion.criterion, `${criterionPath}.criterion`, errors);
    }
    if (hasOwn(criterion, 'points')
      && (typeof criterion.points !== 'number' || !Number.isFinite(criterion.points) || criterion.points <= 0)) {
      addError(errors, `${criterionPath}.points`, 'expected a positive number.');
    }
  });
}

function validateQuestion(question, questionIndex, lessonPath, errors, context) {
  const path = `${lessonPath}.quiz.questions[${questionIndex}]`;
  if (!requireFields(question, QUESTION_FIELDS, path, errors)) return;
  rejectUnknownFields(question, [...QUESTION_FIELDS, ...QUESTION_OPTIONAL_FIELDS], path, errors);

  for (const field of ['id', 'question', 'explanation', 'difficulty', 'concept']) {
    if (hasOwn(question, field)) checkString(question[field], `${path}.${field}`, errors);
  }

  if (hasOwn(question, 'id') && typeof question.id === 'string' && question.id.length > 0) {
    if (context.questionIds.has(question.id)) {
      addError(errors, `${path}.id`, `duplicate question id "${question.id}".`);
    } else {
      context.questionIds.add(question.id);
    }
  }

  if (hasOwn(question, 'type') && !QUESTION_TYPES.has(question.type)) {
    addError(errors, `${path}.type`, `invalid question type "${question.type}".`);
  }
  if (hasOwn(question, 'cognitiveLevel')) {
    if (!COGNITIVE_LEVELS.has(question.cognitiveLevel)) {
      addError(errors, `${path}.cognitiveLevel`, `invalid cognitiveLevel "${question.cognitiveLevel}".`);
    }
  }

  const optionIds = hasOwn(question, 'options')
    ? checkOptions(question.options, `${path}.options`, errors)
    : new Set();

  if (hasOwn(question, 'correctOptionIds')) {
    checkStringArray(question.correctOptionIds, `${path}.correctOptionIds`, errors);
    checkUniqueStrings(question.correctOptionIds, `${path}.correctOptionIds`, errors);
  }
  if (hasOwn(question, 'correctOrder')) {
    checkStringArray(question.correctOrder, `${path}.correctOrder`, errors, { min: 2 });
    checkUniqueStrings(question.correctOrder, `${path}.correctOrder`, errors);
  }
  if (hasOwn(question, 'answer')
    && (typeof question.answer !== 'number' || !Number.isFinite(question.answer))) {
    addError(errors, `${path}.answer`, 'expected a finite number.');
  }
  if (hasOwn(question, 'tolerance')
    && (typeof question.tolerance !== 'number' || !Number.isFinite(question.tolerance) || question.tolerance < 0)) {
    addError(errors, `${path}.tolerance`, 'expected a non-negative finite number.');
  }
  if (hasOwn(question, 'unit')) checkString(question.unit, `${path}.unit`, errors);
  if (hasOwn(question, 'modelAnswer')) {
    checkString(question.modelAnswer, `${path}.modelAnswer`, errors);
  }
  if (hasOwn(question, 'rubric')) checkRubric(question.rubric, `${path}.rubric`, errors);

  switch (question.type) {
    case 'multiple-choice':
      requireFields(question, ['options', 'correctOptionIds'], path, errors);
      checkCorrectOptions(question, path, optionIds, 1, 1, errors);
      break;
    case 'multi-select':
      requireFields(question, ['options', 'correctOptionIds'], path, errors);
      checkCorrectOptions(question, path, optionIds, 2, null, errors);
      break;
    case 'ordering':
      requireFields(question, ['options', 'correctOrder'], path, errors);
      checkOrdering(question, path, optionIds, errors);
      break;
    case 'numeric':
      requireFields(question, ['answer', 'tolerance', 'unit'], path, errors);
      break;
    case 'constructed-response':
      requireFields(question, ['modelAnswer', 'rubric'], path, errors);
      break;
    default:
      break;
  }
}

function validateQuiz(quiz, lesson, lessonPath, errors, context) {
  const path = `${lessonPath}.quiz`;
  if (!requireFields(quiz, ['passingScore', 'sampleSize', 'questions'], path, errors)) return;
  rejectUnknownFields(quiz, ['passingScore', 'sampleSize', 'questions'], path, errors);

  if (hasOwn(quiz, 'passingScore')) {
    if (typeof quiz.passingScore !== 'number' || !Number.isFinite(quiz.passingScore)
      || quiz.passingScore < 0 || quiz.passingScore > 100) {
      addError(errors, `${path}.passingScore`, 'expected a number from 0 to 100.');
    }
    if (hasOwn(lesson, 'level') && hasOwn(LEVEL_PASSING_SCORES, lesson.level)
      && quiz.passingScore !== LEVEL_PASSING_SCORES[lesson.level]) {
      addError(
        errors,
        `${path}.passingScore`,
        `expected ${LEVEL_PASSING_SCORES[lesson.level]} for level ${lesson.level}; received ${quiz.passingScore}.`,
      );
    }
  }

  if (hasOwn(quiz, 'sampleSize') && quiz.sampleSize !== 5) {
    addError(errors, `${path}.sampleSize`, `expected 5; received ${quiz.sampleSize}.`);
  }

  if (!hasOwn(quiz, 'questions')) return;
  if (!Array.isArray(quiz.questions)) {
    addError(errors, `${path}.questions`, 'expected an array.');
    return;
  }
  if (quiz.questions.length < 8 || quiz.questions.length > 10) {
    addError(errors, `${path}.questions`, `expected 8–10 questions; received ${quiz.questions.length}.`);
  }

  quiz.questions.forEach((question, index) => {
    validateQuestion(question, index, lessonPath, errors, context);
  });

  const counts = {
    recall: 0,
    application: 0,
    analysis: 0,
    failure: 0,
    artifactNumeric: 0,
  };
  for (const question of quiz.questions) {
    if (!isObject(question)) continue;
    if (['recall', 'application', 'analysis', 'failure'].includes(question.cognitiveLevel)) {
      counts[question.cognitiveLevel] += 1;
    }
    if (['artifact', 'numeric'].includes(question.cognitiveLevel)) {
      counts.artifactNumeric += 1;
    }
  }

  const minimums = [
    ['recall', 2, counts.recall],
    ['application', 3, counts.application],
    ['analysis', 1, counts.analysis],
    ['failure', 1, counts.failure],
    ['artifact/numeric', 1, counts.artifactNumeric],
  ];
  for (const [category, minimum, actual] of minimums) {
    if (actual < minimum) {
      addError(
        errors,
        path,
        `invalid cognitive distribution: at least ${minimum} ${category} item(s) required; found ${actual}.`,
      );
    }
  }
}

function validateLesson(lesson, lessonIndex, errors, context) {
  const path = `lessons[${lessonIndex}]`;
  if (!requireFields(lesson, LESSON_FIELDS, path, errors)) return;
  rejectUnknownFields(lesson, LESSON_FIELDS, path, errors);

  if (hasOwn(lesson, 'id')) {
    if (checkString(lesson.id, `${path}.id`, errors)
      && !/^ST-(101|201|301|401|PHD)-[0-9]{2}$/.test(lesson.id)) {
      addError(errors, `${path}.id`, 'expected an ID like ST-101-01 or ST-PHD-30.');
    }
  }
  if (hasOwn(lesson, 'level') && !hasOwn(LEVEL_PASSING_SCORES, lesson.level)) {
    addError(errors, `${path}.level`, `invalid level "${lesson.level}".`);
  }
  if (hasOwn(lesson, 'id') && hasOwn(lesson, 'level') && hasOwn(lesson, 'number')
    && typeof lesson.id === 'string'
    && hasOwn(LEVEL_PASSING_SCORES, lesson.level)
    && Number.isInteger(lesson.number) && lesson.number >= 1 && lesson.number <= 30) {
    const idLevel = lesson.level === 'PhD' ? 'PHD' : lesson.level;
    const expectedId = `ST-${idLevel}-${String(lesson.number).padStart(2, '0')}`;
    if (lesson.id !== expectedId) {
      addError(
        errors,
        `${path}.id`,
        `expected ${expectedId} from level ${lesson.level} and number ${lesson.number}; received ${lesson.id}.`,
      );
    }
  }

  for (const field of ['title', 'subtitle', 'difficulty', 'openingExample', 'businessLens', 'technicalLens']) {
    if (hasOwn(lesson, field)) checkString(lesson[field], `${path}.${field}`, errors);
  }
  if (hasOwn(lesson, 'estimatedMinutes')
    && (typeof lesson.estimatedMinutes !== 'number' || !Number.isFinite(lesson.estimatedMinutes)
      || lesson.estimatedMinutes <= 0)) {
    addError(errors, `${path}.estimatedMinutes`, 'expected a positive number.');
  }
  if (hasOwn(lesson, 'prerequisites')) {
    checkStringArray(lesson.prerequisites, `${path}.prerequisites`, errors);
    checkUniqueStrings(lesson.prerequisites, `${path}.prerequisites`, errors);
  }
  if (hasOwn(lesson, 'outcomes')) {
    checkStringArray(lesson.outcomes, `${path}.outcomes`, errors, { min: 2, max: 4, label: 'outcomes' });
  }
  if (hasOwn(lesson, 'concepts')) {
    checkStringArray(lesson.concepts, `${path}.concepts`, errors, { min: 1, label: 'concepts' });
  }

  if (hasOwn(lesson, 'content')) {
    if (!Array.isArray(lesson.content)) {
      addError(errors, `${path}.content`, 'expected an array.');
    } else {
      if (lesson.content.length < 1) addError(errors, `${path}.content`, 'expected at least 1 content section.');
      lesson.content.forEach((section, index) => {
        const sectionPath = `${path}.content[${index}]`;
        if (!requireFields(section, ['heading', 'body'], sectionPath, errors)) return;
        rejectUnknownFields(section, ['heading', 'body'], sectionPath, errors);
        if (hasOwn(section, 'heading')) checkString(section.heading, `${sectionPath}.heading`, errors);
        if (hasOwn(section, 'body')) checkString(section.body, `${sectionPath}.body`, errors);
      });
    }
  }

  if (hasOwn(lesson, 'workedExample')) {
    const examplePath = `${path}.workedExample`;
    if (requireFields(lesson.workedExample, ['scenario', 'steps', 'result'], examplePath, errors)) {
      rejectUnknownFields(lesson.workedExample, ['scenario', 'steps', 'result'], examplePath, errors);
      if (hasOwn(lesson.workedExample, 'scenario')) {
        checkString(lesson.workedExample.scenario, `${examplePath}.scenario`, errors);
      }
      if (hasOwn(lesson.workedExample, 'steps')) {
        checkStringArray(lesson.workedExample.steps, `${examplePath}.steps`, errors, { min: 1, label: 'steps' });
      }
      if (hasOwn(lesson.workedExample, 'result')) {
        checkString(lesson.workedExample.result, `${examplePath}.result`, errors);
      }
    }
  }

  if (hasOwn(lesson, 'exercise')) {
    const exercisePath = `${path}.exercise`;
    if (requireFields(lesson.exercise, ['guided', 'variation', 'transfer'], exercisePath, errors)) {
      rejectUnknownFields(lesson.exercise, ['guided', 'variation', 'transfer'], exercisePath, errors);
      for (const field of ['guided', 'variation', 'transfer']) {
        if (hasOwn(lesson.exercise, field)) {
          checkStringArray(lesson.exercise[field], `${exercisePath}.${field}`, errors, { min: 1, label: 'steps' });
        }
      }
    }
  }

  if (hasOwn(lesson, 'misconception')) {
    const misconceptionPath = `${path}.misconception`;
    if (requireFields(lesson.misconception, ['claim', 'selfCheck'], misconceptionPath, errors)) {
      rejectUnknownFields(lesson.misconception, ['claim', 'selfCheck'], misconceptionPath, errors);
      for (const field of ['claim', 'selfCheck']) {
        if (hasOwn(lesson.misconception, field)) {
          checkString(lesson.misconception[field], `${misconceptionPath}.${field}`, errors);
        }
      }
    }
  }

  if (hasOwn(lesson, 'failureModes')) {
    if (!Array.isArray(lesson.failureModes)) {
      addError(errors, `${path}.failureModes`, 'expected an array.');
    } else {
      if (lesson.failureModes.length < 1) addError(errors, `${path}.failureModes`, 'expected at least 1 failure mode.');
      lesson.failureModes.forEach((failureMode, index) => {
        const failurePath = `${path}.failureModes[${index}]`;
        if (!requireFields(failureMode, ['mode', 'signal', 'response'], failurePath, errors)) return;
        rejectUnknownFields(failureMode, ['mode', 'signal', 'response'], failurePath, errors);
        for (const field of ['mode', 'signal', 'response']) {
          if (hasOwn(failureMode, field)) checkString(failureMode[field], `${failurePath}.${field}`, errors);
        }
      });
    }
  }

  if (hasOwn(lesson, 'lab')) {
    const labPath = `${path}.lab`;
    if (requireFields(lesson.lab, ['type', 'title', 'description', 'data'], labPath, errors)) {
      rejectUnknownFields(lesson.lab, ['type', 'title', 'description', 'data'], labPath, errors);
      for (const field of ['type', 'title', 'description']) {
        if (hasOwn(lesson.lab, field)) checkString(lesson.lab[field], `${labPath}.${field}`, errors);
      }
      if (hasOwn(lesson.lab, 'data') && !isObject(lesson.lab.data) && !Array.isArray(lesson.lab.data)) {
        addError(errors, `${labPath}.data`, 'expected an object or array.');
      }
    }
  }

  if (hasOwn(lesson, 'quiz')) validateQuiz(lesson.quiz, lesson, path, errors, context);

  if (hasOwn(lesson, 'sources')) {
    if (!Array.isArray(lesson.sources)) {
      addError(errors, `${path}.sources`, 'expected an array.');
    } else {
      if (lesson.sources.length < 1) addError(errors, `${path}.sources`, 'expected at least 1 source.');
      lesson.sources.forEach((source, index) => {
        const sourcePath = `${path}.sources[${index}]`;
        if (!requireFields(source, ['id', 'title'], sourcePath, errors)) return;
        rejectUnknownFields(source, ['id', 'title', 'url', 'reviewedAt'], sourcePath, errors);
        for (const field of ['id', 'title', 'url', 'reviewedAt']) {
          if (hasOwn(source, field)) checkString(source[field], `${sourcePath}.${field}`, errors);
        }
        if (hasOwn(source, 'reviewedAt') && typeof source.reviewedAt === 'string') {
          const value = source.reviewedAt;
          const parsed = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00Z`) : null;
          if (!parsed || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
            addError(errors, `${sourcePath}.reviewedAt`, 'expected a real ISO calendar date in YYYY-MM-DD format.');
          }
        }
      });
    }
  }

  if (hasOwn(lesson, 'evidenceOptions')) {
    const optionsPath = `${path}.evidenceOptions`;
    if (requireFields(lesson.evidenceOptions, ['business', 'technical'], optionsPath, errors)) {
      rejectUnknownFields(lesson.evidenceOptions, ['business', 'technical'], optionsPath, errors);
      for (const field of ['business', 'technical']) {
        if (hasOwn(lesson.evidenceOptions, field)) checkString(lesson.evidenceOptions[field], `${optionsPath}.${field}`, errors);
      }
    }
  }


  if (hasOwn(lesson, 'artifactPrerequisites')) {
    const artifactPath = `${path}.artifactPrerequisites`;
    if (!Array.isArray(lesson.artifactPrerequisites)) {
      addError(errors, artifactPath, 'expected an array of nano-project IDs.');
    } else {
      const seen = new Set();
      lesson.artifactPrerequisites.forEach((id, index) => {
        if (!['101', '201', '301', '401', 'PhD'].includes(id)) addError(errors, `${artifactPath}[${index}]`, `unknown nano-project prerequisite "${id}".`);
        if (seen.has(id)) addError(errors, `${artifactPath}[${index}]`, `duplicate nano-project prerequisite "${id}".`);
        seen.add(id);
      });
    }
  }


  if (hasOwn(lesson, 'outcomeAssessment')) {
    const assessmentPath = `${path}.outcomeAssessment`;
    if (!Array.isArray(lesson.outcomeAssessment)) {
      addError(errors, assessmentPath, 'expected an array of outcome mappings.');
    } else {
      const questionIdsInLesson = new Set(
        (Array.isArray(lesson.quiz?.questions) ? lesson.quiz.questions : [])
          .filter((question) => isObject(question) && typeof question.id === 'string')
          .map((question) => question.id),
      );
      const outcomeCount = Array.isArray(lesson.outcomes) ? lesson.outcomes.length : 0;
      const seen = new Set();
      lesson.outcomeAssessment.forEach((entry, index) => {
        const entryPath = `${assessmentPath}[${index}]`;
        if (!isObject(entry)) { addError(errors, entryPath, 'expected an object.'); return; }
        rejectUnknownFields(entry, ['outcomeIndex', 'questionIds'], entryPath, errors);
        if (!Number.isInteger(entry.outcomeIndex) || entry.outcomeIndex < 1 || entry.outcomeIndex > outcomeCount) {
          addError(errors, `${entryPath}.outcomeIndex`, `expected an outcome index from 1 to ${outcomeCount}.`);
        } else if (seen.has(entry.outcomeIndex)) {
          addError(errors, `${entryPath}.outcomeIndex`, `duplicate outcome mapping ${entry.outcomeIndex}.`);
        } else seen.add(entry.outcomeIndex);
        if (!Array.isArray(entry.questionIds) || entry.questionIds.length === 0) {
          addError(errors, `${entryPath}.questionIds`, 'expected at least one question ID.');
        } else {
          entry.questionIds.forEach((questionId, questionIndex) => {
            if (!questionIdsInLesson.has(questionId)) addError(errors, `${entryPath}.questionIds[${questionIndex}]`, `unknown question ID "${questionId}" for this lesson.`);
          });
        }
      });
      if (seen.size !== outcomeCount) addError(errors, assessmentPath, 'every lesson outcome must map to at least one assessment question.');
    }
  }

  if (hasOwn(lesson, 'casePacks')) {
    checkStringArray(lesson.casePacks, `${path}.casePacks`, errors, { min: 1, label: 'case packs' });
    checkUniqueStrings(lesson.casePacks, `${path}.casePacks`, errors);
  }
}

export function validateCourse(course, { final = false } = {}) {
  const lessons = Array.isArray(course) ? course : course?.lessons;
  if (!Array.isArray(lessons)) {
    return {
      valid: false,
      errors: ['course: expected an array of lessons or an object with a lessons array.'],
      stats: { lessons: 0, questions: 0 },
    };
  }

  const errors = [];
  const context = { questionIds: new Set() };
  const lessonIndices = new Map();
  const levelLessonCounts = new Map();
  let greatestLevelIndex = -1;
  let questionCount = 0;

  lessons.forEach((lesson, index) => {
    const path = `lessons[${index}]`;
    const level = isObject(lesson) && hasOwn(LEVEL_PASSING_SCORES, lesson.level) ? lesson.level : null;
    const levelIndex = level === null ? null : LEVEL_ORDER.indexOf(level);
    const levelLessonIndex = level === null ? null : (levelLessonCounts.get(level) ?? 0);
    if (!final && levelIndex !== null) {
      if (levelIndex < greatestLevelIndex) {
        addError(errors, `${path}.level`, `expected approved level order; received ${level} after ${LEVEL_ORDER[greatestLevelIndex]}.`);
      }
      greatestLevelIndex = Math.max(greatestLevelIndex, levelIndex);
    }
    if (level !== null) levelLessonCounts.set(level, levelLessonIndex + 1);

    if (isObject(lesson) && hasOwn(lesson, 'number')) {
      if (!Number.isInteger(lesson.number) || lesson.number < 1 || lesson.number > 30) {
        addError(errors, `${path}.number`, 'expected an integer from 1 to 30.');
      } else if (final && lesson.number !== index + 1) {
        addError(errors, `${path}.number`, `expected contiguous lesson number ${index + 1}; received ${lesson.number}.`);
      } else if (!final && levelLessonIndex !== null) {
        const expectedNumber = levelIndex * 6 + 1 + levelLessonIndex;
        if (lesson.number !== expectedNumber) {
          addError(errors, `${path}.number`, `expected contiguous lesson number ${expectedNumber} for level ${level}; received ${lesson.number}.`);
        }
      }
    }

    if (isObject(lesson) && typeof lesson.id === 'string' && lesson.id.length > 0) {
      if (lessonIndices.has(lesson.id)) {
        addError(errors, `${path}.id`, `duplicate lesson id "${lesson.id}".`);
      } else {
        lessonIndices.set(lesson.id, index);
      }
    }

    if (isObject(lesson) && isObject(lesson.quiz) && Array.isArray(lesson.quiz.questions)) {
      questionCount += lesson.quiz.questions.length;
    }
    validateLesson(lesson, index, errors, context);
  });

  lessons.forEach((lesson, index) => {
    if (!isObject(lesson) || !Array.isArray(lesson.prerequisites)) return;
    lesson.prerequisites.forEach((prerequisite, prerequisiteIndex) => {
      if (typeof prerequisite !== 'string') return;
      const path = `lessons[${index}].prerequisites[${prerequisiteIndex}]`;
      if (prerequisite === lesson.id) {
        addError(errors, path, 'a lesson cannot be its own prerequisite.');
      } else if (prerequisite === NANO_PROJECT_MILESTONE && lesson.id === NANO_PROJECT_LESSON) {
        // The blueprint requires the non-lesson PhD nano-project only before Lesson 29.
      } else if (!lessonIndices.has(prerequisite)) {
        addError(errors, path, `unknown prerequisite "${prerequisite}".`);
      } else if (lessonIndices.get(prerequisite) >= index) {
        addError(errors, path, `prerequisite "${prerequisite}" must reference an earlier lesson.`);
      }
    });
  });

  if (final) {
    if (lessons.length !== 30) {
      addError(errors, 'course', `final validation requires exactly 30 lessons; received ${lessons.length}.`);
    }
    if (questionCount !== 272) {
      addError(errors, 'course', `final validation requires exactly 272 questions; received ${questionCount}.`);
    }

    for (const level of LEVEL_ORDER) {
      const count = lessons.filter((lesson) => isObject(lesson) && lesson.level === level).length;
      if (count !== 6) {
        addError(errors, 'course', `final level ${level} must contain six lessons; received ${count}.`);
      }
    }

    lessons.forEach((lesson, index) => {
      if (!isObject(lesson) || !Number.isInteger(lesson.number) || lesson.number < 1 || lesson.number > 30) return;
      const expectedLevel = LEVEL_ORDER[Math.floor((lesson.number - 1) / 6)];
      if (lesson.level !== expectedLevel) {
        addError(errors, `lessons[${index}].level`, `expected ${expectedLevel} in the final approved order; received ${lesson.level}.`);
      }
    });

    if (lessons.length === 30) {
      let totalMinutes = 0;
      APPROVED_LESSONS.forEach((expected, index) => {
        const lesson = lessons[index];
        const path = `lessons[${index}]`;
        if (!isObject(lesson)) return;
        if (lesson.id !== expected.id) addError(errors, `${path}.id`, `expected approved lesson ${expected.id}; received ${lesson.id}.`);
        if (lesson.number !== expected.number) addError(errors, `${path}.number`, `expected approved lesson number ${expected.number}; received ${lesson.number}.`);
        if (lesson.level !== expected.level) addError(errors, `${path}.level`, `expected approved level ${expected.level}; received ${lesson.level}.`);
        if (lesson.title !== expected.title) addError(errors, `${path}.title`, `expected approved title "${expected.title}"; received ${lesson.title}.`);
        if (lesson.estimatedMinutes !== expected.minutes) addError(errors, `${path}.estimatedMinutes`, `expected approved duration ${expected.minutes}; received ${lesson.estimatedMinutes}.`);
        if (!Array.isArray(lesson.prerequisites) || JSON.stringify(lesson.prerequisites) !== JSON.stringify(expected.prerequisites)) {
          addError(errors, `${path}.prerequisites`, `expected approved prerequisites ${expected.prerequisites.join(', ') || '(none)'}; received ${JSON.stringify(lesson.prerequisites)}.`);
        }
        if (lesson.lab?.type !== expected.labType) addError(errors, `${path}.lab.type`, `expected approved lab type "${expected.labType}"; received ${lesson.lab?.type}.`);
        if (Array.isArray(lesson.quiz?.questions)) {
          if (lesson.quiz.questions.length !== expected.questions) {
            addError(errors, `${path}.quiz.questions`, `expected ${expected.questions} approved questions; received ${lesson.quiz.questions.length}.`);
          }
          lesson.quiz.questions.forEach((question, questionIndex) => {
            if (isObject(question) && typeof question.id === 'string' && !new RegExp(`^${expected.id}-Q\\d+$`).test(question.id)) {
              addError(errors, `${path}.quiz.questions[${questionIndex}].id`, `expected a question ID tied to ${expected.id}; received ${question.id}.`);
            }
          });
        }
        if (typeof lesson.estimatedMinutes === 'number' && Number.isFinite(lesson.estimatedMinutes)) {
          totalMinutes += lesson.estimatedMinutes;
        }
      });
      if (totalMinutes !== 1430) {
        addError(errors, 'course', `final validation requires exactly 1430 estimated minutes; received ${totalMinutes}.`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    stats: { lessons: lessons.length, questions: questionCount },
  };
}

function readJson(filePath) {
  try {
    return JSON.parse(readFileSync(filePath, 'utf8'));
  } catch (error) {
    throw new Error(`Could not read JSON from ${filePath}: ${error.message}`);
  }
}

function lessonsFromData(data) {
  if (Array.isArray(data)) return data;
  if (isObject(data) && Array.isArray(data.lessons)) return data.lessons;
  return [data];
}

const NON_LESSON_JSON_FILES = new Set(['lesson.schema.json', 'manifest.json']);

function loadLessons(targetPath) {
  const stats = statSync(targetPath);
  if (stats.isFile()) return lessonsFromData(readJson(targetPath));
  if (!stats.isDirectory()) throw new Error(`Validation target is not a file or directory: ${targetPath}`);

  return readdirSync(targetPath, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name))
    .flatMap((entry) => {
      const entryPath = resolve(targetPath, entry.name);
      if (entry.isDirectory()) return loadLessons(entryPath);
      if (!entry.isFile() || !entry.name.endsWith('.json') || NON_LESSON_JSON_FILES.has(entry.name)) {
        return [];
      }
      return lessonsFromData(readJson(entryPath));
    });
}

function main(args) {
  const final = args.includes('--final');
  const targets = args.filter((arg) => arg !== '--final');
  if (targets.some((arg) => arg.startsWith('--')) || targets.length > 1) {
    console.error('Usage: node scripts/validate-course.mjs [--final] [course.json|lessons-directory]');
    process.exitCode = 1;
    return;
  }

  try {
    const targetPath = resolve(targets[0] ?? 'lessons');
    const result = validateCourse(loadLessons(targetPath), { final });
    const lessonLabel = result.stats.lessons === 1 ? 'lesson' : 'lessons';
    const questionLabel = result.stats.questions === 1 ? 'question' : 'questions';
    const summary = `${result.stats.lessons} ${lessonLabel}, ${result.stats.questions} ${questionLabel}`;

    if (result.valid) {
      console.log(`Valid ${final ? 'final' : 'partial'} course: ${summary}.`);
      return;
    }

    console.error(`Invalid ${final ? 'final' : 'partial'} course: ${summary}.`);
    result.errors.forEach((error) => console.error(`- ${error}`));
    process.exitCode = 1;
  } catch (error) {
    console.error(`Validation failed: ${error.message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
