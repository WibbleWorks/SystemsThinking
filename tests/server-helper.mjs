import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import vm from 'node:vm';

const fixtureNanoProjects = JSON.parse(readFileSync(resolve(import.meta.dirname, '..', 'nano-projects.json'), 'utf8'));
const FIXTURE_DATE = '2026-12-27T00:00:00Z';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

export async function startServer(root) {
  const server = http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://localhost');
      const pathname = decodeURIComponent(url.pathname);
      const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const file = resolve(root, relative);
      if (file !== root && !file.startsWith(`${root}${sep}`)) {
        response.writeHead(403).end('Forbidden');
        return;
      }
      const body = await readFile(file);
      const extension = file.slice(file.lastIndexOf('.'));
      response.writeHead(200, {
        'Content-Type': MIME[extension] ?? 'application/octet-stream',
        'Cache-Control': 'no-cache',
        'Service-Worker-Allowed': '/',
      });
      response.end(body);
    } catch (error) {
      response.writeHead(error?.code === 'ENOENT' ? 404 : 400).end('Not found');
    }
  });
  await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));
  const { port } = server.address();
  return {
    origin: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolveClose) => server.close(resolveClose)),
  };
}

export function loadCourse(root) {
  const context = {};
  vm.runInNewContext(readFileSync(resolve(root, 'course-data.js'), 'utf8'), context);
  return JSON.parse(JSON.stringify(context.SYSTEMS_COURSE));
}

function fixtureNanoEvidence(spec) {
  return {
    completedAt: FIXTURE_DATE,
    artifacts: Object.fromEntries(spec.requiredArtifactFields.map((field) => [field.id, `Fixture ${field.label} artifact (test data)`])),
    confirmations: Object.fromEntries(spec.checklist.map((item) => [item.id, true])),
  };
}

function fixtureProposalReview() {
  return {
    status: 'approved',
    proposalArtifact: 'Fixture proposal artifact with architecture, risk, and evaluation evidence',
    panelFeedback: 'Fixture panel feedback with architecture, risk, and economic challenges',
    revisionLog: 'Fixture revision log recording responses, decisions, and unresolved disagreements',
    reviewedAt: FIXTURE_DATE,
    reviewer: { name: 'Fixture Reviewer (test data)', role: 'Automated fixture metadata; not independent human review' },
    localAttestation: true,
    attestationStatus: 'unverified-local',
  };
}

export function progressFixture(completedLessons, currentLessonId = null, lessons = []) {
  const quizAttempts = Object.fromEntries(completedLessons
    .filter((id) => id.startsWith('ST-') && id !== 'ST-PHD-30' && id !== 'ST-NANO')
    .map((id) => {
      const lesson = lessons.find((item) => item.id === id);
      const questions = lesson?.quiz?.questions?.slice(0, lesson.quiz.sampleSize) ?? [];
      const possible = questions.reduce((total, question) => total + (question.type === 'constructed-response' ? question.rubric.reduce((sum, criterion) => sum + criterion.points, 0) : 1), 0) || 1;
      return [id, [{ passed: true, score: 100, earned: possible, possible, completedAt: '2026-12-27T00:00:00Z', questionIds: questions.map((question) => question.id), conceptScores: {} }]];
    }));
  const completionEvidence = Object.fromEntries(Object.entries(quizAttempts).map(([id, attempts]) => [id, attempts[0]]));
  const nanoProjects = Object.fromEntries(fixtureNanoProjects
    .filter((spec) => spec.id === 'PhD' ? completedLessons.includes('ST-NANO') : completedLessons.includes(spec.anchorLesson))
    .map((spec) => [spec.id, fixtureNanoEvidence(spec)]));
  const hasPhdMilestone = completedLessons.includes('ST-NANO');
  const proposalRequired = currentLessonId === 'ST-PHD-30'
    || (completedLessons.includes('ST-PHD-29') && currentLessonId !== 'ST-PHD-29');
  return {
    version: 1,
    completedLessons: [...completedLessons],
    quizAttempts,
    completionEvidence,
    notes: {},
    currentLessonId,
    selectedCase: null,
    reviewQueue: [],
    reviewSchedule: {},
    milestoneEvidence: hasPhdMilestone ? {
      completedAt: FIXTURE_DATE,
      requirements: fixtureNanoProjects.find((spec) => spec.id === 'PhD').checklist.map((item) => item.label),
    } : null,
    nanoProjects,
    proposalReview: proposalRequired ? fixtureProposalReview() : null,
    capstoneResult: null,
    theme: 'light',
    lastVisited: null,
  };
}
