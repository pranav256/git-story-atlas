const hoursAgo = (hours) => new Date(Date.now() - hours * 3_600_000).toISOString();

export const DEMO_COMMITS = [
  ['The quiet craft of the loading state', 'Mira Chen', 3, 0], ['Make empty states feel like an invitation', 'Mira Chen', 18, 0],
  ['Tighten the rhythm of the project cards', 'Jon Bell', 31, 2], ['Keep focus in the search field', 'Mira Chen', 54, 0],
  ['Give the timeline room to breathe', 'Tomas Vale', 72, 1], ['A calmer palette for late nights', 'Mira Chen', 96, 0],
  ['Add a small, useful keyboard shortcut', 'Jon Bell', 119, 3], ['Bring branch context into the header', 'Mira Chen', 144, 0],
  ['One clear action per first visit', 'Tomas Vale', 170, 1], ['Count only changes that matter', 'Mira Chen', 196, 0],
  ['An export you can read tomorrow', 'Jon Bell', 220, 2], ['The first page of the story', 'Mira Chen', 247, 0],
  ['Let the commit list stay legible', 'Tomas Vale', 274, 1], ['A little contrast goes a long way', 'Mira Chen', 300, 0],
  ['Make the date do the talking', 'Jon Bell', 328, 4], ['Keep the smallest screen in mind', 'Mira Chen', 360, 0],
  ['Ship the first useful slice', 'Tomas Vale', 405, 1], ['A note on what this graph cannot say', 'Mira Chen', 443, 0]
].map(([message, author, hours, day]) => ({
  message, author, date: new Date(Date.now() - day * 86_400_000 - hours * 3_600_000).toISOString(),
  sha: `${(message.toLowerCase().replace(/[^a-z]/g, '') + '0000000').slice(0, 7)}`,
  url: '#', additions: 18 + (hours % 67), deletions: 3 + (hours % 18)
}));

export function parseRepository(value) {
  const parts = value.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '').split('/').map((part) => part.trim());
  if (parts.length !== 2 || parts.some((part) => !part)) return null;
  return { owner: parts[0], name: parts[1] };
}

export function normalizeCommit(commit) {
  const data = commit.commit ?? {};
  const author = data.author ?? {};
  return {
    message: (data.message ?? 'Untitled change').split('\n')[0],
    author: commit.author?.login ?? author.name ?? 'Unknown author',
    date: author.date ?? data.committer?.date ?? '',
    sha: (commit.sha ?? '').slice(0, 7), url: commit.html_url ?? '#',
    additions: commit.stats?.additions ?? null, deletions: commit.stats?.deletions ?? null
  };
}

export function activityFor(commits, now = new Date(), days = 14) {
  const result = Array.from({ length: days }, (_, i) => {
    const date = new Date(now); date.setUTCHours(0, 0, 0, 0); date.setUTCDate(date.getUTCDate() - (days - i - 1));
    return { key: date.toISOString().slice(0, 10), date, count: 0 };
  });
  const byDate = new Map(result.map((item) => [item.key, item]));
  for (const commit of commits) {
    const timestamp = Date.parse(commit.date ?? '');
    if (!Number.isFinite(timestamp)) continue;
    const day = byDate.get(new Date(timestamp).toISOString().slice(0, 10));
    if (day) day.count += 1;
  }
  return result;
}

export function visibleCommits(commits, author = 'all', query = '') {
  const needle = query.trim().toLowerCase();
  return commits.filter((commit) => (author === 'all' || commit.author === author)
    && (!needle || `${commit.message} ${commit.author} ${commit.sha}`.toLowerCase().includes(needle)));
}
