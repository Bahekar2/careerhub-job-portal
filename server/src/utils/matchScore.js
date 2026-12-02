/**
 * Rule-based "AI-style" match engine.
 * Score (0-100) = 70% skill overlap + 20% experience fit + 10% location/remote fit.
 * It is deterministic and explainable. See README for how to swap in an LLM/embedding model.
 */
const norm = (s) => String(s).trim().toLowerCase();

export function computeMatch(job, user) {
  const jobSkills = (job.skills || []).map(norm);
  const userSkills = new Set((user.skills || []).map(norm));

  const matched = jobSkills.filter((s) => userSkills.has(s));
  const missing = jobSkills.filter((s) => !userSkills.has(s));
  const skillPart = jobSkills.length ? matched.length / jobSkills.length : 0.5;

  const exp = user.experienceYears ?? 0;
  let expPart = 1;
  if (exp < job.experienceMin) expPart = Math.max(0, 1 - (job.experienceMin - exp) / 3);
  else if (exp > job.experienceMax + 2) expPart = 0.6;

  const locPart =
    job.workMode === 'remote' ||
    (user.location && norm(job.location).includes(norm(user.location)))
      ? 1
      : 0.3;

  const score = Math.round(skillPart * 70 + expPart * 20 + locPart * 10);
  return { score, matched, missing };
}
