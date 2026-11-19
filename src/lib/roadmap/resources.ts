/**
 * Verified learning resources.
 *
 * Only add links that a team member has opened and verified. The roadmap
 * never generates URLs itself (and AI output is stripped of URLs); it only
 * attaches entries from this registry. Currently limited to the official
 * documentation home pages of the tools themselves.
 */
export const VERIFIED_RESOURCES: Record<string, { title: string; url: string }[]> = {
  Python: [{ title: "Python documentation (official)", url: "https://docs.python.org/3/" }],
  Docker: [{ title: "Docker Docs (official)", url: "https://docs.docker.com/" }],
  Git: [{ title: "Git documentation (official)", url: "https://git-scm.com/doc" }],
  PostgreSQL: [{ title: "PostgreSQL documentation (official)", url: "https://www.postgresql.org/docs/" }],
  React: [{ title: "React documentation (official)", url: "https://react.dev/learn" }],
  JavaScript: [{ title: "MDN Web Docs: JavaScript", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript" }],
  HTML: [{ title: "MDN Web Docs: HTML", url: "https://developer.mozilla.org/en-US/docs/Web/HTML" }],
  CSS: [{ title: "MDN Web Docs: CSS", url: "https://developer.mozilla.org/en-US/docs/Web/CSS" }],
  TypeScript: [{ title: "TypeScript Handbook (official)", url: "https://www.typescriptlang.org/docs/" }],
  Kubernetes: [{ title: "Kubernetes documentation (official)", url: "https://kubernetes.io/docs/home/" }],
  Django: [{ title: "Django documentation (official)", url: "https://docs.djangoproject.com/" }],
  FastAPI: [{ title: "FastAPI documentation (official)", url: "https://fastapi.tiangolo.com/" }],
  Pandas: [{ title: "pandas documentation (official)", url: "https://pandas.pydata.org/docs/" }],
  "scikit-learn": [{ title: "scikit-learn User Guide (official)", url: "https://scikit-learn.org/stable/user_guide.html" }],
};

export function resourcesFor(skill: string): { title: string; url: string }[] {
  return VERIFIED_RESOURCES[skill] ?? [];
}
