// Tests for cloudfront-functions/canonical-url/function.js. The function file has no
// exports (the CloudFront Functions runtime doesn't allow them), so it is
// loaded into a vm sandbox and `handler` is read from there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('./function.js', import.meta.url), 'utf8');
const sandbox = {};
runInNewContext(source, sandbox);
const { handler } = sandbox;

function run(uri, { host = 'theroadsideemporium.com', querystring = {} } = {}) {
  return handler({ request: { uri, querystring, headers: { host: { value: host } } } });
}

function location(result) {
  assert.equal(result.statusCode, 301);
  return result.headers.location.value;
}

test('canonical URLs are served, with the directory index added', () => {
  assert.equal(run('/').uri, '/index.html');
  assert.equal(run('/vendors/').uri, '/vendors/index.html');
  assert.equal(run('/blog/navigating-seasonal-opportunities/').uri, '/blog/navigating-seasonal-opportunities/index.html');
});

test('files are served as they are', () => {
  for (const uri of ['/robots.txt', '/sitemap-index.xml', '/404.html', '/_astro/index.abc123.css', '/images/blog/x/photo.jpg']) {
    assert.equal(run(uri).uri, uri);
  }
});

test('a missing trailing slash redirects to the slash form', () => {
  assert.equal(location(run('/vendors')), 'https://theroadsideemporium.com/vendors/');
  assert.equal(location(run('/blog')), 'https://theroadsideemporium.com/blog/');
  assert.equal(location(run('/blog/navigating-seasonal-opportunities')), 'https://theroadsideemporium.com/blog/navigating-seasonal-opportunities/');
});

test('an explicit index.html redirects to the directory URL', () => {
  assert.equal(location(run('/index.html')), 'https://theroadsideemporium.com/');
  assert.equal(location(run('/vendors/index.html')), 'https://theroadsideemporium.com/vendors/');
});

test('the www host redirects to the bare domain in one hop', () => {
  assert.equal(location(run('/', { host: 'www.theroadsideemporium.com' })), 'https://theroadsideemporium.com/');
  assert.equal(location(run('/vendors', { host: 'WWW.theroadsideemporium.com' })), 'https://theroadsideemporium.com/vendors/');
  assert.equal(location(run('/robots.txt', { host: 'www.theroadsideemporium.com' })), 'https://theroadsideemporium.com/robots.txt');
});

test('query strings survive a redirect', () => {
  const querystring = {
    utm_source: { value: 'facebook' },
    tag: { value: 'a', multiValue: [{ value: 'a' }, { value: 'b' }] },
    flag: { value: '' },
  };
  assert.equal(location(run('/vendors', { querystring })), 'https://theroadsideemporium.com/vendors/?utm_source=facebook&tag=a&tag=b&flag');
});
