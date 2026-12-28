# CloudFront Functions

Code for the [CloudFront Functions](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/cloudfront-functions.html) attached to the production distribution in front of theroadsideemporium.com.

This code runs at CloudFront's edge, not in visitors' browsers, so it must never be bundled into the site or uploaded to the S3 bucket. That holds as long as it stays out of `src/` and `public/`: Astro only builds `src/` and copies `public/`, and `scripts/deploy.mjs` only uploads `dist/`.

## Layout

One folder per function, named for what it does:

```
cloudfront-functions/
  <name>/
    function.js         # the code exactly as it is pasted into CloudFront
    function.test.mjs   # node:test tests, run by `npm test`
```

| Folder | Event | What it does |
| --- | --- | --- |
| `canonical-url/` | Viewer request | 301s `www.`, no-trailing-slash and `/index.html` URLs to `https://theroadsideemporium.com/<path>/`, and rewrites `/<path>/` to `/<path>/index.html` for S3 |

## Writing a function

- Runtime is `cloudfront-js-2.0`: plain JavaScript, no `import`/`export`, no npm packages, and a top-level `function handler(event)`.
- Because the file has no exports, tests load it with `vm.runInNewContext` and read `handler` from the sandbox (see `canonical-url/function.test.mjs`).
- Keep `function.js` exactly what CloudFront should run, so it can be pasted (or later deployed) without a build step.

## Publishing (manual for now)

1. CloudFront → Functions → open the function attached to the distribution's default behavior (or create one, runtime `cloudfront-js-2.0`).
2. Replace its code with `function.js` and save.
3. Use the console's Test tab. For `canonical-url`: a `/vendors` request should return a 301 to `/vendors/`, and a `/vendors/` request should come back with the URI rewritten to `/vendors/index.html`.
4. Publish, and check that the function is associated with the default behavior for the right event (Viewer request for `canonical-url`). If `www.theroadsideemporium.com` is served by a separate distribution, associate it there too.

Deploying these from CI instead of by hand is tracked in roadside-emporium-site#30.
