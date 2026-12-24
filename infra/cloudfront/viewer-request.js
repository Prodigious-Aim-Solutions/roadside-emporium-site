// CloudFront Function (viewer request) for the production distribution in
// front of the theroadsideemporium.com S3 bucket.
//
// Why this exists: Search Console reported "Duplicate, Google chose
// different canonical than user" after roadside-emporium-site#29 (v0.5.0)
// put a canonical tag on every page. The tag always names
// https://theroadsideemporium.com/<path>/, but the CDN still answers the
// other spellings of the same page with a 200 and the same HTML:
//
//   https://theroadsideemporium.com/vendors        (no trailing slash)
//   https://www.theroadsideemporium.com/vendors/   (www host)
//   https://theroadsideemporium.com/vendors/index.html
//
// With several live copies, Google can keep the copy it already knew and
// ignore the tag. This function makes the canonical URL the only one that
// answers: every other spelling gets a 301 to it, in a single hop.
//
// It also does the directory-index rewrite the site needs (/vendors/ ->
// /vendors/index.html) because S3 behind Origin Access Control has no
// "index document" of its own.
//
// This file is NOT deployed by deploy.yml. It is pasted into the CloudFront
// console (Functions -> the distribution's viewer-request function, runtime
// cloudfront-js-2.0) and published there. See CLAUDE.md, "CloudFront
// viewer-request function", for the steps. If the distribution already has
// a viewer-request function, check what it does before replacing it, and
// carry over anything this file doesn't cover.
//
// Keep it to plain ES2020-ish JavaScript with no imports or exports: that
// is all the CloudFront Functions runtime accepts. The test file loads it
// in a Node vm sandbox for the same reason.

var CANONICAL_HOST = 'theroadsideemporium.com';
var REDIRECT_HOSTS = ['www.theroadsideemporium.com'];

function buildQueryString(querystring) {
  var parts = [];
  for (var key in querystring) {
    var entry = querystring[key];
    var values = entry.multiValue ? entry.multiValue : [entry];
    for (var i = 0; i < values.length; i++) {
      var value = values[i].value;
      parts.push(value === '' ? key : key + '=' + value);
    }
  }
  return parts.length ? '?' + parts.join('&') : '';
}

function redirect(uri, querystring) {
  return {
    statusCode: 301,
    statusDescription: 'Moved Permanently',
    headers: {
      location: { value: 'https://' + CANONICAL_HOST + uri + buildQueryString(querystring) },
    },
  };
}

// eslint-disable-next-line no-unused-vars -- called by the CloudFront runtime
function handler(event) {
  var request = event.request;
  var host = request.headers.host ? request.headers.host.value.toLowerCase() : '';
  var uri = request.uri;
  var lastSegment = uri.substring(uri.lastIndexOf('/') + 1);
  var target = uri;

  // /vendors/index.html -> /vendors/ (and /index.html -> /)
  if (lastSegment === 'index.html') {
    target = uri.substring(0, uri.length - 'index.html'.length);
  } else if (lastSegment !== '' && lastSegment.indexOf('.') === -1) {
    // /vendors -> /vendors/ (only for extensionless paths, so /robots.txt,
    // /sitemap-index.xml, /404.html and /_astro/*.css are left alone)
    target = uri + '/';
  }

  if (target !== uri || REDIRECT_HOSTS.indexOf(host) !== -1) {
    return redirect(target, request.querystring);
  }

  if (uri.charAt(uri.length - 1) === '/') {
    request.uri = uri + 'index.html';
  }
  return request;
}
