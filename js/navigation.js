export function isLessonRouteHash(hash) {
  return typeof hash === 'string' && hash.startsWith('#lesson=');
}

export function parseLessonHash(hash) {
  const match = hash.match(/^#lesson=(ST-(?:101|201|301|401|PHD)-\d{2})$/);
  return match ? match[1] : null;
}

export function getAdjacentLessons(lessons, id) {
  const index = lessons.findIndex((lesson) => lesson.id === id);
  if (index < 0) return { previous: null, next: null };
  return {
    previous: index > 0 ? lessons[index - 1] : null,
    next: index < lessons.length - 1 ? lessons[index + 1] : null,
  };
}

export function createNavigator({ lessons, canAccess, render, getHash, setHash }) {
  function goTo(id, source = 'direct') {
    if (!lessons.some((lesson) => lesson.id === id)) return { ok: false, reason: 'unknown', id };
    if (!canAccess(id)) return { ok: false, reason: 'locked', id };
    setHash(`#lesson=${id}`);
    render(id);
    return { ok: true, id };
  }

  function start() {
    const hash = getHash();
    const nonLessonFragment = Boolean(hash) && !isLessonRouteHash(hash);
    const id = nonLessonFragment ? null : parseLessonHash(hash);
    if (id) {
      const result = goTo(id, 'hash');
      if (result.ok) return result;
    }
    const first = lessons[0];
    if (!first) return { ok: false, reason: 'empty', id: null };
    if (nonLessonFragment) {
      if (!canAccess(first.id)) return { ok: false, reason: 'locked', id: first.id };
      render(first.id);
      return { ok: true, id: first.id, reason: 'non-lesson' };
    }
    const result = goTo(first.id, 'fallback');
    return result.ok ? { ok: true, id: result.id, reason: 'fallback' } : result;
  }

  return { goTo, start };
}
