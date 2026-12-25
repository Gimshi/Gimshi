// Fetch public GitHub profile data. Uses no dependencies (Node 20+ fetch).

const API = 'https://api.github.com';

const LANGUAGE_COLORS = {
  TypeScript: '#4f8cff',
  JavaScript: '#f7df1e',
  Python: '#4b8bbe',
  HTML: '#ff6b4a',
  CSS: '#7c8cff',
  Vue: '#42b883',
  React: '#61dafb',
  Haskell: '#a78bfa',
  'Jupyter Notebook': '#ff8a3d',
  Java: '#f89820',
  'C++': '#659ad2',
  C: '#8b9bb4',
  'C#': '#9b7cff',
  Go: '#22d3ee',
  Rust: '#ff7a59',
  PHP: '#8b9cf7',
  Ruby: '#ff5b6e',
  Kotlin: '#c084fc',
  Swift: '#ff8a65',
  Dart: '#38bdf8',
  Shell: '#7dd3a8',
  'Jupyter Notebooks': '#ff8a3d',
};

export function languageColor(language) {
  return LANGUAGE_COLORS[language] || '#6ff2d6';
}

function authHeaders(token) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'pixel-contribution-profile',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function ghJson(path, token) {
  const response = await fetch(`${API}${path}`, { headers: authHeaders(token) });
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`GitHub API ${response.status} for ${path}: ${body.slice(0, 160)}`);
  }
  return response.json();
}

async function fetchAllRepos(username, token) {
  const repos = [];
  for (let page = 1; page <= 4; page++) {
    const batch = await ghJson(
      `/users/${encodeURIComponent(username)}/repos?per_page=100&page=${page}&sort=pushed`,
      token,
    );
    if (!Array.isArray(batch) || batch.length === 0) break;
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  return repos;
}

function extractAttr(attrs, name) {
  const match = attrs.match(new RegExp(`\\b${name}="([^"]*)"`));
  return match ? match[1] : '';
}

function decodeEntities(text) {
  return text
    .replaceAll('&amp;', '&')
    .replaceAll('&#39;', "'")
    .replaceAll('&quot;', '"')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>');
}

/**
 * Scrape the public contribution calendar. The calendar is server-rendered on
 * github.com and is not part of the REST API.
 */
export function parseContributionHtml(html) {
  const tips = new Map();
  for (const match of html.matchAll(/<tool-tip\b([^>]*)>([\s\S]*?)<\/tool-tip>/g)) {
    const id = extractAttr(match[1], 'for');
    if (!id) continue;
    const text = decodeEntities(match[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
    tips.set(id, text);
  }

  const byDate = new Map();
  for (const match of html.matchAll(/<td\b([^>]*)>/g)) {
    const attrs = match[1];
    if (!/ContributionCalendar-day/.test(attrs) && !/data-date=/.test(attrs)) continue;
    const date = extractAttr(attrs, 'data-date');
    if (!date) continue;
    const id = extractAttr(attrs, 'id');
    const level = Number(extractAttr(attrs, 'data-level') || 0);
    const tip = id ? tips.get(id) || '' : '';
    const countMatch = tip.match(/^(\d+)\s+contribution/i);
    const count = countMatch ? Number(countMatch[1]) : level;
    byDate.set(date, { date, count, level });
  }

  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

async function fetchContributionsFromGithub(username) {
  const response = await fetch(`https://github.com/users/${encodeURIComponent(username)}/contributions`, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; pixel-contribution-profile)', Accept: 'text/html' },
  });
  if (!response.ok) throw new Error(`GitHub contributions page returned ${response.status}`);
  const html = await response.text();
  const days = parseContributionHtml(html);
  if (days.length < 28) throw new Error('Could not read the contribution calendar.');
  return days;
}

async function fetchContributionsFromApi(username) {
  const response = await fetch(
    `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(username)}?y=last`,
    { headers: { 'User-Agent': 'pixel-contribution-profile' } },
  );
  if (!response.ok) throw new Error(`Contribution API returned ${response.status}`);
  const json = await response.json();
  if (!json || !Array.isArray(json.contributions)) throw new Error('Contribution API returned no days.');
  return json.contributions.map((day) => ({
    date: day.date,
    count: Number(day.count) || 0,
    level: Number(day.level) || 0,
  }));
}

function dateDiffInDays(a, b) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
}

export function summarizeContributions(days) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  let total = 0;
  let activeDays = 0;
  let bestStreak = 0;
  let streak = 0;
  let busiest = { date: sorted[0]?.date || '', count: 0 };
  let previousDate = null;

  for (const day of sorted) {
    total += day.count;
    if (day.count > 0) {
      activeDays += 1;
      streak = previousDate && dateDiffInDays(previousDate, day.date) === 1 ? streak + 1 : 1;
      bestStreak = Math.max(bestStreak, streak);
    } else {
      streak = 0;
    }
    if (day.count > busiest.count) busiest = { date: day.date, count: day.count };
    previousDate = day.date;
  }

  return {
    days: sorted,
    total,
    activeDays,
    bestStreak,
    busiest,
    startDate: sorted[0]?.date || '',
    endDate: sorted.at(-1)?.date || '',
  };
}

function shortRepoName(fullName) {
  return String(fullName || '').split('/').at(-1) || 'repo';
}

function fallbackCommits(repos) {
  return repos
    .filter((repo) => !repo.fork)
    .slice(0, 10)
    .map((repo) => ({
      repo: repo.name,
      message: repo.description ? `Update ${repo.description}` : 'Update project files',
      date: repo.pushed_at || '',
      url: repo.html_url || '',
    }));
}

export async function fetchGithubData(config) {
  const username = config.username;
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
  const warnings = [];

  const user = await ghJson(`/users/${encodeURIComponent(username)}`, token);
  const login = user.login || username;
  const repos = await fetchAllRepos(login, token);

  let contributionDays;
  try {
    contributionDays = await fetchContributionsFromGithub(login);
  } catch (error) {
    warnings.push(`GitHub calendar scrape failed (${error.message}); using the public contribution API.`);
    contributionDays = await fetchContributionsFromApi(login);
  }
  const contributions = summarizeContributions(contributionDays);

  let commitTotal = null;
  let latestCommits = [];
  try {
    const search = await ghJson(
      `/search/commits?q=author:${encodeURIComponent(login)}&sort=author-date&order=desc&per_page=20`,
      token,
    );
    commitTotal = Number.isFinite(search.total_count) ? search.total_count : null;
    latestCommits = (search.items || [])
      .map((item) => ({
        repo: shortRepoName(item.repository?.full_name || item.repository?.name),
        message: String(item.commit?.message || '').split('\n')[0].trim(),
        date: item.commit?.author?.date || item.commit?.committer?.date || '',
        url: item.html_url || '',
      }))
      .filter((item) => item.message);
  } catch (error) {
    warnings.push(`Commit search failed (${error.message}); the monitor uses recent repository updates.`);
  }

  if (latestCommits.length === 0) latestCommits = fallbackCommits(repos);

  const profileRepoName = login.toLowerCase();
  const ownedRepos = repos.filter((repo) => !repo.fork);
  const featuredPool = ownedRepos.filter((repo) => repo.name.toLowerCase() !== profileRepoName);
  const languages = new Map();
  for (const repo of featuredPool) {
    if (!repo.language) continue;
    languages.set(repo.language, (languages.get(repo.language) || 0) + 1);
  }
  const topLanguages = [...languages.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 5)
    .map(([name, count]) => ({ name, count, color: languageColor(name) }));

  const stars = repos.reduce((sum, repo) => sum + (Number(repo.stargazers_count) || 0), 0);

  return {
    user: {
      login,
      name: user.name || login,
      avatarUrl: user.avatar_url || `https://github.com/${login}.png`,
      htmlUrl: user.html_url || `https://github.com/${login}`,
      bio: user.bio || '',
      followers: Number(user.followers) || 0,
      publicRepos: Number(user.public_repos) || repos.length,
    },
    repos,
    ownedRepos,
    featuredPool,
    contributions,
    topLanguages,
    latestCommits,
    commitTotal,
    stars,
    warnings,
  };
}

export async function fetchAvatar(url, destination) {
  const response = await fetch(url, { headers: { 'User-Agent': 'pixel-contribution-profile' } });
  if (!response.ok) throw new Error(`Avatar download returned ${response.status}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length < 200) throw new Error('Avatar download was empty.');
  const { writeFile } = await import('node:fs/promises');
  await writeFile(destination, buffer);
}

export function pickProjects(config, data) {
  const pool = new Map(data.featuredPool.map((repo) => [repo.name.toLowerCase(), repo]));
  const configured = Array.isArray(config.featuredProjects) ? config.featuredProjects : [];
  const picked = [];

  for (const entry of configured) {
    const name = typeof entry === 'string' ? entry : entry.repo;
    const repo = pool.get(String(name || '').toLowerCase());
    if (!repo) {
      data.warnings.push(`Featured project "${name}" was not found in the public repositories; skipped.`);
      continue;
    }
    picked.push({
      repo,
      description:
        (typeof entry === 'object' && entry.description) ||
        repo.description ||
        'No description yet. Edit profile.config.json to add one.',
    });
    pool.delete(repo.name.toLowerCase());
  }

  if (picked.length < 4) {
    const rest = [...pool.values()].sort(
      (a, b) => Date.parse(b.pushed_at || 0) - Date.parse(a.pushed_at || 0),
    );
    for (const repo of rest) {
      if (picked.length >= 4) break;
      picked.push({
        repo,
        description: repo.description || 'No description yet. Edit profile.config.json to add one.',
      });
    }
  }

  return picked.slice(0, 6);
}
