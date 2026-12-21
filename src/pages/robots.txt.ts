// roadside-emporium-site#26/#27 — a plain static public/robots.txt file
// can't vary by environment, and GH Pages staging (a public, crawlable
// URL duplicating production's content) genuinely needs different rules
// than production does — so this is a small API route instead, following
// the same isGhPagesStaging branching astro.config.mjs/BaseLayout.astro
// already use elsewhere in this repo.
import type { APIRoute } from 'astro';

const isGhPagesStaging = process.env.DEPLOY_TARGET === 'gh-pages';

// roadside-emporium-site#25 — @astrojs/sitemap's output is always an
// index file plus one or more numbered data files (`sitemap-index.xml` /
// `sitemap-0.xml`), never a single flat `sitemap.xml` — there's no config
// option to change that shape, only the `sitemap` name prefix itself. A
// sitemap index pointing at one data file is standard, fully-supported
// sitemap practice, so this points at the real file the integration
// actually produces rather than a URL that would 404.
const PRODUCTION_SITEMAP_URL = 'https://theroadsideemporium.com/sitemap-index.xml';

export const GET: APIRoute = () => {
  // Staging is a public, crawlable mirror of production content under a
  // different URL — disallowing it entirely avoids duplicate-content
  // indexing, as a second line of defense alongside BaseLayout's
  // cross-domain canonical tag (roadside-emporium-site#28).
  const body = isGhPagesStaging
    ? 'User-agent: *\nDisallow: /\n'
    : `User-agent: *\nAllow: /\n\nSitemap: ${PRODUCTION_SITEMAP_URL}\n`;

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
