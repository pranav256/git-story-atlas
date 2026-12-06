import { activityFor, DEMO_COMMITS, normalizeCommit, parseRepository, visibleCommits } from './core.mjs';

const $ = (selector) => document.querySelector(selector);
const form = $('#repo-form'), input = $('#repo-input'), status = $('#status'), branch = $('#branch');
const list = $('#commit-list'), authorFilter = $('#author-filter'), search = $('#commit-search');
const COMMIT_PAGE_SIZE = 100;
const MAX_ACTIVITY_PAGES = 6;
let commits = DEMO_COMMITS, shown = 8, repo = 'A small, thoughtful project', isDemo = true;

const shortDate = (value) => new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(value));
const fullDate = (value) => new Intl.DateTimeFormat(undefined, { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(value));
const relative = (value) => {
  const hours = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 3_600_000));
  return hours < 24 ? `${hours || 1}h ago` : `${Math.floor(hours / 24)}d ago`;
};

function render() {
  $('#sample-label').hidden = !isDemo;
  const days = activityFor(commits);
  const total = days.reduce((sum, day) => sum + day.count, 0);
  $('#activity-total').textContent = total;
  $('#activity-summary').textContent = total ? `${total} little changes, over fourteen days.` : 'A quiet stretch in the last two weeks.';
  const peak = Math.max(1, ...days.map((day) => day.count));
  const heatmap = $('#heatmap');
  heatmap.setAttribute('aria-label', `Daily commit counts: ${days.map((day) => `${shortDate(day.date)}, ${day.count} ${day.count === 1 ? 'commit' : 'commits'}`).join('; ')}`);
  heatmap.replaceChildren(...days.map((day) => {
    const cell = document.createElement('span');
    cell.className = 'heat-cell'; cell.dataset.level = day.count ? Math.min(4, Math.ceil(day.count / peak * 4)) : 0;
    cell.title = `${day.count} ${day.count === 1 ? 'commit' : 'commits'} on ${fullDate(day.date)}`;
    cell.setAttribute('aria-hidden', 'true'); return cell;
  }));
  $('#activity-coverage').textContent = isDemo ? 'Illustrative sample activity; dates use UTC.'
    : `Counts use ${commits.length} loaded commits (up to ${COMMIT_PAGE_SIZE * MAX_ACTIVITY_PAGES}); dates use UTC.`;
  const authors = [...new Set(commits.map((item) => item.author))].sort();
  const oldAuthor = authorFilter.value;
  authorFilter.replaceChildren(new Option('Every author', 'all'), ...authors.map((name) => new Option(name, name)));
  if (authors.includes(oldAuthor)) authorFilter.value = oldAuthor;
  const filtered = visibleCommits(commits, authorFilter.value, search.value);
  list.replaceChildren(...filtered.slice(0, shown).map((commit) => {
    const row = document.createElement('article'); row.className = 'commit-row';
    const date = document.createElement('time'); date.className = 'commit-date'; date.dateTime = commit.date; date.textContent = shortDate(commit.date); date.title = fullDate(commit.date);
    const main = document.createElement('div'); main.className = 'commit-main';
    const message = document.createElement('a'); message.className = 'commit-message'; message.href = commit.url; message.textContent = commit.message;
    if (commit.url === '#') message.removeAttribute('href'); else { message.target = '_blank'; message.rel = 'noreferrer'; }
    const meta = document.createElement('div'); meta.className = 'commit-meta'; meta.textContent = `${relative(commit.date)}${commit.additions == null ? '' : ` · +${commit.additions} / −${commit.deletions}`}`;
    main.append(message, meta);
    const author = document.createElement('span'); author.className = 'commit-author'; author.textContent = commit.author;
    const sha = document.createElement('a'); sha.className = 'commit-sha'; sha.textContent = commit.sha; sha.href = commit.url;
    if (commit.url === '#') sha.removeAttribute('href'); else { sha.target = '_blank'; sha.rel = 'noreferrer'; }
    row.append(date, main, author, sha); return row;
  }));
  if (!filtered.length) list.innerHTML = '<p class="empty-state">No commits match that little search.</p>';
  $('#more').hidden = filtered.length <= shown;
}

async function fetchJson(url) {
  const response = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
  if (!response.ok) {
    if (response.status === 403 || response.status === 429) throw new Error('GitHub is rate-limiting requests for now. Give it a little time, then try again.');
    if (response.status === 404) throw new Error('That repository was not found, or it is private. Try a public owner / repo.');
    throw new Error(`GitHub returned ${response.status}. Try again in a moment.`);
  }
  return response.json();
}

async function loadRepository(value, selectedBranch) {
  const repository = parseRepository(value);
  if (!repository) throw new Error('Enter a repository as owner / name.');
  const { owner, name } = repository;
  status.textContent = 'Reading the repository…';
  const root = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
  const info = await fetchJson(root);
  const branchRows = await fetchJson(`${root}/branches?per_page=100`);
  if (!Array.isArray(branchRows)) throw new Error('GitHub did not return a branch list.');
  const available = branchRows.map((row) => row.name);
  const chosen = available.includes(selectedBranch) ? selectedBranch : info.default_branch;
  const loaded = [];
  for (let page = 1; page <= MAX_ACTIVITY_PAGES; page += 1) {
    const rows = await fetchJson(`${root}/commits?per_page=${COMMIT_PAGE_SIZE}&page=${page}&sha=${encodeURIComponent(chosen)}`);
    if (!Array.isArray(rows)) throw new Error('GitHub did not return a commit list.');
    loaded.push(...rows.map(normalizeCommit).filter((item) => item.date));
    if (rows.length < COMMIT_PAGE_SIZE) break;
  }
  commits = loaded;
  repo = `${owner} / ${name}`; isDemo = false;
  $('#repo-title').textContent = `${info.full_name} has a story.`;
  branch.replaceChildren(...available.map((item) => new Option(item, item)));
  branch.value = chosen;
  status.textContent = `Showing ${commits.length} recent commits from ${info.full_name}.`;
  shown = 8; render();
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  try { await loadRepository(input.value, branch.value); }
  catch (error) { status.textContent = error.message; }
});
branch.addEventListener('change', async () => {
  if (isDemo) return;
  try { await loadRepository(input.value, branch.value); }
  catch (error) { status.textContent = error.message; }
});
authorFilter.addEventListener('change', () => { shown = 8; render(); });
search.addEventListener('input', () => { shown = 8; render(); });
$('#more').addEventListener('click', () => { shown += 8; render(); });

render();
$('#repo-title').textContent = `${repo} has a story.`;
status.textContent = 'Sample story shown · search a public owner / repo to read live commits.';
