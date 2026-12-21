// Shared by astro.config.mjs (plain Node, for the sitemap integration's
// `serialize` hook) and BaseLayout.astro's canonical-tag computation —
// kept here as plain .mjs rather than .ts since astro.config.mjs imports
// it directly under Node with no Vite/esbuild transform in between.

// Astro's `base` config rewrites asset URLs it generates itself, but
// never a raw string path we already have in hand (the same limitation
// documented for hand-written hrefs elsewhere in this repo) — so a path
// that already includes the GH Pages staging base prefix
// ('/roadside-emporium-site/...') needs it stripped back off to get the
// real, environment-independent site path.
export function stripBase(pathname, base) {
  if (base !== '/' && pathname.startsWith(base)) {
    return '/' + pathname.slice(base.length);
  }
  return pathname;
}

export function withTrailingSlash(pathname) {
  return pathname.endsWith('/') ? pathname : `${pathname}/`;
}
