const norm = (value) => String(value || "").toLowerCase().replace(/\s+/g, " ").trim();

function tokens(value) {
  return norm(value)
    .split(/[^a-z0-9\u20b9]+/)
    .filter(Boolean);
}

function tokenOverlap(a, b) {
  const left = new Set(tokens(a));
  const right = tokens(b);
  if (!right.length) return 0;
  const hits = right.filter((token) => left.has(token)).length;
  return hits / right.length;
}

function regionMatches(elementRegion, wantedRegion) {
  const left = norm(elementRegion);
  const right = norm(wantedRegion);
  return left === right || left.includes(right) || right.includes(left);
}

function scoreElement(element, target, { relaxed = false } = {}) {
  let score = 0;

  if (target.role && norm(element.role) !== norm(target.role)) return -1;
  if (target.role) score += 10;

  if (target.region && !relaxed) {
    if (!regionMatches(element.region, target.region)) return -1;
    score += 8;
  }

  if (target.context && !relaxed) {
    if (!norm(element.context).includes(norm(target.context))) return -1;
    score += 6;
  }

  const name = norm(element.name);
  const wanted = norm(target.name);

  if (wanted) {
    if (name === wanted) score += 100;
    else if (name.startsWith(wanted)) score += 70;
    else if (name.includes(wanted)) score += 50;
    else {
      const overlap = tokenOverlap(element.name, target.name);
      if (overlap < 0.5) return -1;
      score += Math.round(overlap * 40);
    }
  }

  if (element.disabled) score -= 30;
  return score;
}

function best(candidates) {
  return candidates.sort((a, b) => b.score - a.score || a.element.name.length - b.element.name.length)[0];
}

/**
 * Resolve a semantic target ({role, name, region, context}) against an
 * observation. Falls back progressively (drop context -> drop region -> fuzzy
 * name) and reports `healed: true` when a relaxation was required.
 */
export function resolveTarget(observation, target = {}, options = {}) {
  const allowHealed = options.allowHealed !== false;

  const strict = observation.elements
    .map((element) => ({ element, score: scoreElement(element, target) }))
    .filter((candidate) => candidate.score >= 0);

  if (strict.length) {
    const winner = best(strict);
    return { element: winner.element, score: winner.score, healed: false };
  }

  if (!allowHealed) return { element: null, score: 0, healed: false };

  const relaxations = [
    { ...target, context: undefined },
    { ...target, context: undefined, region: undefined }
  ];

  for (const relaxedTarget of relaxations) {
    const matches = observation.elements
      .map((element) => ({ element, score: scoreElement(element, relaxedTarget, { relaxed: true }) }))
      .filter((candidate) => candidate.score >= 0);
    if (matches.length) {
      const winner = best(matches);
      return { element: winner.element, score: winner.score, healed: true };
    }
  }

  return { element: null, score: 0, healed: false };
}

/** Find a region's text by its heading, tolerating partial matches. */
export function findRegion(observation, region) {
  if (!region) return { name: "Page", text: observation.regions.Page || observation.text };
  const exact = Object.keys(observation.regions).find((key) => norm(key) === norm(region));
  if (exact) return { name: exact, text: observation.regions[exact] };
  const partial = Object.keys(observation.regions).find((key) => regionMatches(key, region));
  if (partial) return { name: partial, text: observation.regions[partial] };
  return null;
}

export function countMatches(observation, target = {}) {
  return observation.elements.filter((element) => scoreElement(element, target) >= 0).length;
}
