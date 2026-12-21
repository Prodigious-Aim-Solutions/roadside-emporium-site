import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import { resolveLastmod } from './scripts/sitemap-lastmod.mjs';
import { stripBase, withTrailingSlash } from './scripts/url-helpers.mjs';

// roadside-emporium-site#5 — GH Pages staging serves from a repo-name
// subpath (https://prodigious-aim-solutions.github.io/roadside-emporium-site/),
// while production (#6, not yet wired) will be the real custom domain at
// the root. DEPLOY_TARGET is set by deploy-pages.yml's build step only;
// a local/production build (no env var set) gets the production shape by
// default, same "staging is the opt-in" precedent knolocal-docs' own
// config comment documents.
const isGhPagesStaging = process.env.DEPLOY_TARGET === 'gh-pages';
const base = isGhPagesStaging ? '/roadside-emporium-site/' : '/';

// Unlike a hand-written internal link in an .astro template (which can
// read import.meta.env.BASE_URL directly), a root-relative image path
// written in a blog post's Markdown body (`![alt](/images/...)`) is
// rendered as a plain <img src="/images/..."> with no base-path
// awareness at all — on GH Pages staging that 404s, since the asset
// actually lives under the `/roadside-emporium-site/` subpath. This
// rehype plugin rewrites any such root-relative <img src> at build time
// so every post's images (not just newly-added ones) work on both
// staging and production without each post having to special-case it.
function rehypeBaseUrlImages() {
  const baseWithoutTrailingSlash = base.replace(/\/$/, '');
  return (tree) => {
    const visit = (node) => {
      if (node.type === 'element' && node.tagName === 'img' && typeof node.properties?.src === 'string') {
        const src = node.properties.src;
        if (src.startsWith('/') && !src.startsWith(base) && src !== baseWithoutTrailingSlash) {
          node.properties.src = baseWithoutTrailingSlash + src;
        }
      }
      node.children?.forEach(visit);
    };
    visit(tree);
  };
}

export default defineConfig({
  site: isGhPagesStaging
    ? 'https://prodigious-aim-solutions.github.io'
    : 'https://theroadsideemporium.com',
  // Trailing slash matters here: BASE_URL doesn't normalize one in, so
  // without it every `${import.meta.env.BASE_URL}blog/...`-style link
  // (see src/pages/blog/index.astro) would miss a `/` between the repo
  // name and the path (confirmed directly — built as
  // "/roadside-emporium-siteblog/..." without this).
  base,
  // roadside-emporium-site#28 — Search Console was showing `/vendors` and
  // `/vendors/` as two separately-indexed pages. Astro's default output
  // (`build.format: 'directory'`, unchanged here) always writes
  // `<page>/index.html`, so the trailing-slash form is the one real
  // canonical URL for every route already; this just makes that policy
  // explicit rather than leaving it as `'ignore'`'s implicit default.
  // Pairs with BaseLayout.astro's canonical tag and the handful of
  // internal hrefs that were missing their trailing slash.
  trailingSlash: 'always',
  // Astro 7's default Markdown processor ("Sätteri") doesn't run
  // remarkPlugins/rehypePlugins at all — they need the classic
  // remark/rehype `unified` processor from `@astrojs/markdown-remark`
  // (an official Astro package, installed as a direct dependency)
  // explicitly selected here. `gfm`/`smartypants` default to `true` in
  // both processors, so this doesn't change how any existing post renders.
  markdown: {
    processor: unified({ rehypePlugins: [rehypeBaseUrlImages] }),
  },
  // roadside-emporium-site#25 — official Astro integration, not a
  // hand-rolled generator; it already knows every static route Astro
  // actually built (home/vendors/users/blog index/every post) and already
  // excludes /404 (and /500) on its own (see its own STATUS_CODE_PAGES
  // handling) — no filter needed for that here.
  integrations: [
    sitemap({
      serialize(item) {
        const pathname = withTrailingSlash(stripBase(new URL(item.url).pathname, base));
        const lastmod = resolveLastmod(pathname);
        return lastmod ? { ...item, lastmod } : item;
      },
    }),
  ],
});
