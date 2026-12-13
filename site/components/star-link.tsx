const REPO = 'omukhq/next-router';
const HOUR_S = 3600;

/** The repo's star count from GitHub's public API, or null when it fails. */
async function starCount() {
  try {
    const answer = await fetch(`https://api.github.com/repos/${REPO}`, {
      headers: { Accept: 'application/vnd.github+json' },
      next: { revalidate: HOUR_S },
    });
    if (!answer.ok) return null;
    const repo: unknown = await answer.json();
    if (
      typeof repo === 'object' &&
      repo !== null &&
      'stargazers_count' in repo &&
      typeof repo.stargazers_count === 'number'
    ) {
      return repo.stargazers_count;
    }
    return null;
  } catch {
    return null;
  }
}

/** A link to star the repo on GitHub, with its star count. */
export async function StarLink() {
  const stars = await starCount();
  return (
    <a
      className="star"
      href={`https://github.com/${REPO}`}
      aria-label={
        stars === null
          ? 'Star on GitHub'
          : `Star on GitHub: ${stars} ${stars === 1 ? 'star' : 'stars'}`
      }
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z" />
      </svg>
      Star
      {stars !== null && <data value={stars}>{stars}</data>}
    </a>
  );
}
