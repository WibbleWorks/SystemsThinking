import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { flattenLessons } from '../js/course.js';
import { LAB_CONFIGS, evaluateLab, labTextAlternative } from '../js/labs.js';
import { NANO_REQUIREMENTS } from '../js/progress.js';
import { loadCourse } from '../scripts/build-course-data.mjs';

const root = resolve(import.meta.dirname, '..');
const blueprintText = readFileSync(resolve(root, 'docs/curriculum/systems-thinking-and-design-blueprint.md'), 'utf8');
const course = loadCourse(root);
const lessons = flattenLessons(course);
const nanoProjects = JSON.parse(readFileSync(resolve(root, 'nano-projects.json'), 'utf8'));
const capstone = JSON.parse(readFileSync(resolve(root, 'capstone.json'), 'utf8'));

const levelPassing = { 101: 60, 201: 70, 301: 75, 401: 80, PhD: 80 };
const expectedMinutes = { 101: 215, 201: 255, 301: 270, 401: 270, PhD: 420 };

function defaultValues(type, data, api = { course }) {
  const values = {};
  for (const field of LAB_CONFIGS[type].fields(data, api)) {
    if (field.type === 'checkgroup') {
      values[field.name] = field.options.filter((option) => typeof option === 'object' && option.checked !== undefined ? option.checked : (field.default ?? []).includes(option.value ?? option)).map((option) => option.value ?? option);
    } else {
      values[field.name] = field.default;
    }
  }
  return values;
}

test('source course loads exactly 30 lessons in five levels of six', () => {
  assert.equal(lessons.length, 30);
  assert.deepEqual(course.levels.map((level) => level.id), ['101', '201', '301', '401', 'PhD']);
  for (const level of course.levels) {
    assert.equal(level.lessons.length, 6, level.id);
    assert.equal(level.passingScore, levelPassing[level.id]);
    const minutes = level.lessons.reduce((total, lesson) => total + lesson.estimatedMinutes, 0);
    assert.equal(minutes, expectedMinutes[level.id], level.id);
  }
  assert.equal(lessons.reduce((total, lesson) => total + lesson.estimatedMinutes, 0), 1430);
  assert.equal(lessons.reduce((total, lesson) => total + lesson.quiz.questions.length, 0), 272);
});

test('every lesson has the full substantive contract', () => {
  const ids = new Set();
  for (const lesson of lessons) {
    assert.match(lesson.id, /^ST-(101|201|301|401|PHD)-\d{2}$/);
    assert.equal(ids.has(lesson.id), false, lesson.id);
    ids.add(lesson.id);
    assert.ok(lesson.title.length > 4, lesson.id);
    assert.ok(lesson.subtitle.length > 5, lesson.id);
    assert.ok(lesson.outcomes.length >= 2 && lesson.outcomes.length <= 4, lesson.id);
    assert.ok(lesson.concepts.length >= 1, lesson.id);
    assert.ok(lesson.openingExample.length > 40, lesson.id);
    assert.ok(lesson.businessLens.length > 40, lesson.id);
    assert.ok(lesson.technicalLens.length > 40, lesson.id);
    assert.ok(lesson.content.length >= 2, `${lesson.id} needs substantive content sections`);
    for (const section of lesson.content) {
      assert.ok(section.heading.length > 2 && section.body.length > 40, lesson.id);
    }
    assert.ok(lesson.workedExample.scenario.length > 20, lesson.id);
    assert.ok(lesson.workedExample.steps.length >= 2, lesson.id);
    assert.ok(lesson.workedExample.result.length > 20, lesson.id);
    assert.ok(lesson.exercise.guided.length >= 1, lesson.id);
    assert.ok(lesson.exercise.variation.length >= 1, lesson.id);
    assert.ok(lesson.exercise.transfer.length >= 1, lesson.id);
    assert.ok(lesson.misconception.claim.length > 10, lesson.id);
    assert.ok(lesson.misconception.selfCheck.length > 10, lesson.id);
    assert.ok(lesson.failureModes.length >= 1, lesson.id);
    for (const failure of lesson.failureModes) {
      assert.ok(failure.mode.length > 3 && failure.signal.length > 3 && failure.response.length > 3, lesson.id);
    }
    assert.ok(lesson.evidenceOptions.business.length > 10, lesson.id);
    assert.ok(lesson.evidenceOptions.technical.length > 10, lesson.id);
    assert.deepEqual([...lesson.casePacks].sort(), ['aster', 'meridian', 'northstar'].sort(), lesson.id);
    assert.equal(lesson.quiz.passingScore, levelPassing[lesson.level], lesson.id);
    assert.equal(lesson.quiz.sampleSize, 5, lesson.id);
    const expectedQuestions = ['ST-301-14', 'ST-PHD-30'].includes(lesson.id) ? 10 : 9;
    assert.equal(lesson.quiz.questions.length, expectedQuestions, lesson.id);
    assert.ok(lesson.sources.length >= 1, lesson.id);
    assert.equal(lesson.lab.type, lesson.lab.type.trim(), lesson.id);
    assert.ok(lesson.lab.title.length > 4 && lesson.lab.description.length > 20, lesson.id);
  }
});

test('lesson outcomes match the approved blueprint text and map to assessment questions', () => {
  const blueprintOutcomes = new Map();
  for (const part of blueprintText.split(/\n### /).slice(1)) {
    const match = part.match(/^(ST-(?:101|201|301|401|PHD)-\d{2})/);
    if (!match) continue;
    const block = part.match(/\*\*Outcomes:\*\* Learners can:\n((?:\d+\. .+\n?)+)/);
    if (!block) continue;
    blueprintOutcomes.set(match[1], block[1].trim().split('\n').map((line) => line.replace(/^\d+\.\s*/, '').trim()));
  }
  for (const lesson of lessons) {
    assert.deepEqual(lesson.outcomes, blueprintOutcomes.get(lesson.id), lesson.id);
    assert.ok(Array.isArray(lesson.outcomeAssessment), `${lesson.id} outcomeAssessment`);
    assert.equal(lesson.outcomeAssessment.length, lesson.outcomes.length, `${lesson.id} maps every outcome`);
    const questionIds = new Set(lesson.quiz.questions.map((question) => question.id));
    lesson.outcomeAssessment.forEach((entry, index) => {
      assert.equal(entry.outcomeIndex, index + 1, `${lesson.id} ordered outcome indices`);
      assert.ok(entry.questionIds.length >= 1, `${lesson.id} outcome ${index + 1}`);
      for (const id of entry.questionIds) assert.ok(questionIds.has(id), `${lesson.id} outcome ${index + 1} references ${id}`);
    });
  }
});

test('artifact prerequisites encode the blueprint case-canvas and NP4 gates', () => {
  assert.deepEqual(lessons.find((lesson) => lesson.id === 'ST-201-07').artifactPrerequisites, ['101']);
  assert.deepEqual(lessons.find((lesson) => lesson.id === 'ST-PHD-25').artifactPrerequisites, ['401']);
  assert.deepEqual(lessons.find((lesson) => lesson.id === 'ST-PHD-29').prerequisites, ['ST-PHD-28', 'ST-NANO']);
});

test('question banks have stable IDs, valid types, explanations, and required cognitive mix', () => {
  const questionIds = new Set();
  for (const lesson of lessons) {
    const counts = { recall: 0, application: 0, analysis: 0, failure: 0, artifact: 0, numeric: 0 };
    const expectedIds = lesson.quiz.questions.map((_, index) => `${lesson.id}-Q${index + 1}`);
    assert.deepEqual(lesson.quiz.questions.map((question) => question.id), expectedIds, lesson.id);
    for (const question of lesson.quiz.questions) {
      assert.equal(questionIds.has(question.id), false, question.id);
      questionIds.add(question.id);
      assert.ok(['recall', 'application', 'analysis', 'failure', 'artifact', 'numeric'].includes(question.cognitiveLevel), question.id);
      counts[question.cognitiveLevel] += 1;
      assert.ok(question.question.length > 20, question.id);
      assert.ok(question.explanation.length > 20, question.id);
      assert.ok(question.difficulty.length > 0 && question.concept.length > 2, question.id);
      if (question.type === 'multiple-choice') {
        assert.ok(question.options.length >= 3, question.id);
        assert.equal(question.correctOptionIds.length, 1, question.id);
        const optionIds = new Set(question.options.map((option) => option.id));
        assert.equal(optionIds.size, question.options.length, question.id);
        assert.ok(optionIds.has(question.correctOptionIds[0]), question.id);
        assert.ok(question.options.every((option) => option.text.length > 2), question.id);
      } else if (question.type === 'multi-select') {
        assert.ok(question.options.length >= 4, question.id);
        assert.ok(question.correctOptionIds.length >= 2 && question.correctOptionIds.length < question.options.length, question.id);
        const optionIds = new Set(question.options.map((option) => option.id));
        assert.equal(optionIds.size, question.options.length, question.id);
        for (const id of question.correctOptionIds) assert.ok(optionIds.has(id), question.id);
      } else if (question.type === 'ordering') {
        assert.ok(question.options.length >= 2, question.id);
        const optionIds = new Set(question.options.map((option) => option.id));
        assert.deepEqual([...question.correctOrder].sort(), [...optionIds].sort(), question.id);
      } else if (question.type === 'numeric') {
        assert.equal(typeof question.answer, 'number', question.id);
        assert.ok(Number.isFinite(question.answer), question.id);
        assert.ok(typeof question.tolerance === 'number' && question.tolerance >= 0, question.id);
        assert.ok(question.unit.length > 0, question.id);
        assert.equal(question.options, undefined, question.id);
      } else if (question.type === 'constructed-response') {
        assert.ok(question.modelAnswer.length > 40, question.id);
        assert.ok(Array.isArray(question.rubric) && question.rubric.length >= 1, question.id);
        for (const criterion of question.rubric) {
          assert.ok(criterion.criterion.length > 5, question.id);
          assert.ok(typeof criterion.points === 'number' && criterion.points > 0, question.id);
        }
      } else {
        assert.fail(`Unknown question type ${question.type} at ${question.id}`);
      }
    }
    assert.ok(counts.recall >= 2, `${lesson.id} recall ${counts.recall}`);
    assert.ok(counts.application >= 3, `${lesson.id} application ${counts.application}`);
    assert.ok(counts.analysis >= 1, `${lesson.id} analysis ${counts.analysis}`);
    assert.ok(counts.failure >= 1, `${lesson.id} failure ${counts.failure}`);
    assert.ok(counts.artifact + counts.numeric >= 1, `${lesson.id} artifact/numeric`);
  }
});

test('authoring banks avoid all-correct multi-select, duplicate options, and extreme first-position cues', () => {
  for (const lesson of lessons) {
    const single = lesson.quiz.questions.filter((question) => question.type === 'multiple-choice');
    const firstPosition = single.filter((question) => question.options.findIndex((option) => option.id === question.correctOptionIds[0]) === 0).length;
    if (single.length >= 5) assert.ok(firstPosition < single.length, `${lesson.id} puts every correct answer first`);
    for (const question of lesson.quiz.questions) {
      if (question.type === 'multi-select') {
        assert.ok(question.options.some((option) => !question.correctOptionIds.includes(option.id)), question.id);
      }
      if (question.type === 'multiple-choice' || question.type === 'multi-select') {
        const texts = question.options.map((option) => option.text.trim().toLowerCase());
        assert.equal(new Set(texts).size, texts.length, `${question.id} duplicate option text`);
      }
    }
  }
});

test('numeric teaching examples reconcile to published blueprint arithmetic', () => {
  const stockLesson = lessons.find((lesson) => lesson.id === 'ST-101-04');
  const stockValues = stockLesson.lab.data.calculations ?? [];
  assert.ok(stockValues.some((item) => item.answer === 120), 'ST-101-04 must include the 100 + (12 - 10) × 10 = 120 stock check');
  const optionsLesson = lessons.find((lesson) => lesson.id === 'ST-301-13');
  assert.ok((optionsLesson.lab.data.calculations ?? []).some((item) => item.answer === -10 || item.answer === 10), 'ST-301-13 must include the expected-net arithmetic');
  const economicsLesson = lessons.find((lesson) => lesson.id === 'ST-301-16');
  assert.ok((economicsLesson.lab.data.calculations ?? []).some((item) => item.answer === 15), 'ST-301-16 must include contribution 100 - 55 - 20 - 10 = 15');
  const simulationLesson = lessons.find((lesson) => lesson.id === 'ST-PHD-26');
  assert.ok((simulationLesson.lab.data.calculations ?? []).some((item) => item.answer === 52), 'ST-PHD-26 must include 50 + 12 - 10 = 52');
});

test('labs have observable artifact checks, protected data is redacted, and defaults fail closed', () => {
  for (const lesson of lessons) {
    const data = lesson.lab.data;
    assert.ok(LAB_CONFIGS[lesson.lab.type], `${lesson.id} lab type ${lesson.lab.type}`);
    if (lesson.lab.type === 'capstone-dossier') {
      assert.ok(Array.isArray(data.requiredRevisions) && data.requiredRevisions.length >= 3, lesson.id);
    } else {
      assert.ok(Array.isArray(data.decisions) && data.decisions.length >= 2, `${lesson.id} decisions`);
      assert.ok(Array.isArray(data.fields) && data.fields.length >= 2, `${lesson.id} fields`);
      assert.ok(data.scenario.length > 20 && data.artifact.length > 5, lesson.id);
      const decisionIds = new Set();
      for (const decision of data.decisions) {
        assert.ok(decision.id.length > 1 && decision.prompt.length > 10, lesson.id);
        assert.equal(decisionIds.has(decision.id), false, lesson.id);
        decisionIds.add(decision.id);
        assert.ok(Array.isArray(decision.options) && decision.options.length >= 2, lesson.id);
        assert.ok(decision.options.includes(decision.expected), `${lesson.id} decision ${decision.id} expected must be an option`);
        assert.ok(typeof decision.feedback === 'string' && decision.feedback.length > 5, lesson.id);
        assert.ok(typeof decision.explanation === 'string' && decision.explanation.length > 5, lesson.id);
      }
      for (const calculation of data.calculations ?? []) {
        assert.ok(Number.isFinite(calculation.answer), `${lesson.id} calculation ${calculation.id}`);
        assert.ok(typeof calculation.tolerance === 'number' && calculation.tolerance >= 0, lesson.id);
        assert.ok(calculation.label.length > 5, lesson.id);
      }
      for (const field of data.fields) {
        assert.ok(field.id.length > 1 && field.label.length > 8, lesson.id);
        assert.ok((field.minLength ?? 20) >= 10, lesson.id);
      }
      const allIds = [
        ...data.decisions.map((item) => item.id),
        ...(data.calculations ?? []).map((item) => item.id),
        ...data.fields.map((item) => item.id),
      ];
      assert.equal(new Set(allIds).size, allIds.length, `${lesson.id} lab check IDs must be unique across decisions, calculations, and fields`);
    }
    const defaults = defaultValues(lesson.lab.type, data);
    let evaluated;
    assert.doesNotThrow(() => { evaluated = evaluateLab(lesson.lab.type, defaults, data, { course }); }, lesson.id);
    assert.equal(evaluated.warning, true, `${lesson.id} (${lesson.lab.type}) default must fail closed`);
    assert.ok(evaluated.text.length > 10, lesson.id);
    const alternative = labTextAlternative(data, lesson.lab.type);
    assert.ok(!alternative.includes('&quot;expected&quot;') && !alternative.includes('&quot;answer&quot;'), `${lesson.id} alternative must redact expected/answer fields`);
    assert.ok(!alternative.includes('&quot;feedback&quot;') && !alternative.includes('&quot;explanation&quot;'), `${lesson.id} alternative must redact answer explanations`);
    assert.ok(!alternative.includes('&quot;tolerance&quot;'), `${lesson.id} alternative must redact numeric tolerance`);
    assert.ok(!alternative.includes('&quot;formula&quot;'), `${lesson.id} alternative must redact calculation formulas`);
  }
  const simulationAlternative = labTextAlternative(lessons.find((lesson) => lesson.id === 'ST-PHD-26').lab.data, 'model-simulation');
  assert.ok(!simulationAlternative.includes('backlogAfterOnePeriod'), 'ST-PHD-26 must not expose derived backlog answers');
  for (const derived of ['52', '49', '53', '62']) assert.ok(!simulationAlternative.includes(derived), `simulation alternative leaked ${derived}`);
  const adoptionAlternative = labTextAlternative(lessons.find((lesson) => lesson.id === 'ST-401-22').lab.data, 'adoption-plan');
  assert.ok(!adoptionAlternative.includes('40 minutes per day saved') && !adoptionAlternative.includes('(30 × 8) − (40 × 5)'), 'adoption alternative must not give the net-time answer');
  const portfolioAlternative = labTextAlternative(lessons.find((lesson) => lesson.id === 'ST-401-24').lab.data, 'portfolio-decision');
  assert.ok(!portfolioAlternative.includes('(310)') && !portfolioAlternative.includes('(395)'), 'portfolio alternative must not reveal precomputed option costs');
});

test('capstone specification encodes all twelve dossier dimensions, six criteria and risk rule', () => {
  assert.equal(capstone.dossierRequirements.length, 12);
  assert.deepEqual(capstone.dossierRequirements.map((item) => item.id), ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12']);
  assert.equal(capstone.rubric.criteria.length, 6);
  for (let index = 0; index < 6; index += 1) assert.equal(capstone.rubric.criteria[index].id, `C${index + 1}`);
  assert.equal(capstone.rubric.scale.min, 0);
  assert.equal(capstone.rubric.scale.max, 4);
  assert.equal(capstone.rubric.passRule.minimumTotal, 18);
  assert.equal(capstone.rubric.passRule.maximumTotal, 24);
  assert.equal(capstone.rubric.passRule.noZero, true);
  assert.equal(capstone.rubric.passRule.riskCriterion, 'C6');
  assert.equal(capstone.rubric.passRule.minimumRiskScore, 2);
  assert.equal(capstone.rubric.passRule.criticalRevisionRequired, true);
  assert.equal(capstone.rubric.criteria.find((criterion) => criterion.id === 'C6').risk, true);
  for (const criterion of capstone.rubric.criteria) {
    assert.deepEqual(Object.keys(criterion.descriptors ?? {}), ['0', '1', '2', '3', '4'], `${criterion.id} descriptors`);
  }
  assert.equal(capstone.autoPassAllowed, false);
  assert.equal(capstone.assessmentMode, 'independent-human-review-required');
  assert.ok(capstone.defenceChecklist.length >= 6);
  assert.ok(capstone.artifactOptions.business.length >= 3 && capstone.artifactOptions.technical.length >= 3);
  assert.ok(capstone.artifactOptions.commonRequirement.length > 20);
  assert.ok(Object.keys(capstone.caseSafetyMinimums).length === 3);
});

test('nano-project specifications match progress requirements and anchors', () => {
  assert.deepEqual(nanoProjects.map((spec) => spec.id), ['101', '201', '301', '401', 'PhD']);
  assert.deepEqual(nanoProjects.map((spec) => spec.anchorLesson), ['ST-101-06', 'ST-201-12', 'ST-301-18', 'ST-401-24', 'ST-PHD-28']);
  for (const spec of nanoProjects) {
    assert.ok(spec.checklist.length >= 4 && spec.requiredArtifactFields.length >= 4, spec.id);
    assert.ok(spec.failureSignatures.length >= 2, spec.id);
    assert.ok(spec.businessEvidenceOptions.length >= 2 && spec.technicalEvidenceOptions.length >= 2, spec.id);
  }
  assert.deepEqual(nanoProjects.find((spec) => spec.id === 'PhD').checklist.map((item) => item.label), [...NANO_REQUIREMENTS]);
});

test('diagnostic areas provide distinct option-specific support for every option', () => {
  assert.equal(course.diagnostic.ungraded, true);
  assert.equal(course.diagnostic.locksContent, false);
  assert.deepEqual(course.diagnostic.areas.map((area) => area.id), ['terminology', 'artifacts', 'evidenceFormat', 'reviewTopics']);
  for (const area of course.diagnostic.areas) {
    assert.equal(area.optionSupport.length, area.options.length, area.id);
    assert.equal(new Set(area.optionSupport).size, area.options.length, area.id);
  }
});
