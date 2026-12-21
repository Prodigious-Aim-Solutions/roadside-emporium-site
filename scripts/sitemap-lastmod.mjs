// roadside-emporium-site#25 — per-URL <lastmod> for the sitemap.
//
// A blog post's own `updatedDate` frontmatter field is the most accurate
// signal when it's set; every post without one (which, as of this
// writing, is every post except the two from the SEO-strengthening pass)
// falls back to the content file's own last git commit date, which is a
// much better proxy for "when did this actually change" than a fixed or
// absent value. The same git-commit-date fallback applies to the site's
// handful of static top-level pages (home/vendors/users/blog index),
// which have no frontmatter of their own to carry an `updatedDate` at all.
//
// IMPORTANT: this needs the full git history available at build time.
// `actions/checkout@v4`'s default is a shallow clone (fetch-depth: 1) —
// under that, `git log -1 -- <path>` for every single file would all
// return the exact same one commit's date (whichever commit the shallow
// clone happens to contain), regardless of when that file was actually
// last touched. deploy.yml/deploy-pages.yml's checkout steps set
// `fetch-depth: 0` specifically so this works correctly in CI.
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter } from '@astrojs/markdown-remark';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

function gitLastCommitDate(relativePath) {
  try {
    const out = execSync(`git log -1 --format=%cI -- "${relativePath}"`, {
      cwd: ROOT,
      encoding: 'utf-8',
    }).trim();
    return out || undefined;
  } catch {
    // Not a git checkout at all (e.g. a from-scratch local clone with no
    // .git), or the file has no commits yet — either way, no lastmod
    // beats a wrong one.
    return undefined;
  }
}

const STATIC_PAGE_SOURCES = {
  '/': 'src/pages/index.astro',
  '/vendors/': 'src/pages/vendors.astro',
  '/users/': 'src/pages/users.astro',
  '/blog/': 'src/pages/blog/index.astro',
};

// `pathname` here is already base-stripped and trailing-slash-normalized
// (see astro.config.mjs's `serialize` call site) — a plain site-relative
// path like `/blog/some-post/`.
export function resolveLastmod(pathname) {
  const staticSource = STATIC_PAGE_SOURCES[pathname];
  if (staticSource) {
    return gitLastCommitDate(staticSource);
  }

  const postMatch = pathname.match(/^\/blog\/([^/]+)\/$/);
  if (postMatch) {
    const relativePath = `src/content/blog/${postMatch[1]}.md`;
    const fullPath = join(ROOT, relativePath);
    if (!existsSync(fullPath)) return undefined;

    const { frontmatter } = parseFrontmatter(readFileSync(fullPath, 'utf-8'));
    if (frontmatter.updatedDate instanceof Date) {
      return frontmatter.updatedDate.toISOString();
    }
    return gitLastCommitDate(relativePath);
  }

  return undefined;
}
