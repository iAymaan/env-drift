# Env Drift

![Env Drift logo](logo.png)

Find static environment variable names used by JavaScript and TypeScript that are missing from your `.env.example`. Reports contain names only.

[Try the browser demo](https://iaymaan.github.io/env-drift/) · [Report an issue](https://github.com/iAymaan/env-drift/issues/new)

## CLI

Clone this repository and run the bundled scanner with Node.js 22 or later. The bundled scanner needs no installation.

```sh
git clone https://github.com/iAymaan/env-drift.git
node env-drift/bin/env-drift.mjs ./my-app
node env-drift/bin/env-drift.mjs ./my-app --template config/env.example --strict --json
```

The template path is relative to the scan directory. The default filename is `.env.example`. Exit code 0 means no blocking differences, 1 means drift, and 2 means the scan could not complete. With `--strict`, a declared name without a static reference also causes exit code 1. JSON output includes the `missing` and `unused` arrays.

## GitHub Actions

Add the workflow below to a project that contains a checked-in `.env.example`.

```yaml
name: Check environment template
on: [pull_request, push]
permissions:
  contents: read
jobs:
  env-drift:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: iAymaan/env-drift@main
        with:
          root: '.'
          template: '.env.example'
          strict: 'false'
```

## Detection

The scanner uses Babel to parse JavaScript, JSX, TypeScript and TSX. It detects dot and quoted bracket access on `process.env` and `import.meta.env`, optional member access, and direct object destructuring. It skips comments, strings, hidden paths, symlinks and common dependency/build directories. Aliases, computed variable names, and references in unsupported languages are outside its detection. Keep strict mode off if your project documents keys used by those systems. Source files and template values are excluded from reports. The browser demo handles its inputs locally.

## بالعربي

الأداة تقارن أسماء متغيرات البيئة المستخدمة في الكود بالأسماء الموجودة في `.env.example`. تظهر الأسماء الناقصة، والأسماء المذكورة في القالب من غير استخدام مباشر. تقدر تجرّب المثال من صفحة المشروع أو تشغّل الفحص تلقائيًا في GitHub Actions.

## Development

Run `npm ci`, `npm run build`, and `npm test`. Serve the root via `python3 -m http.server 3000` to open the demo. Commit the rebuilt `dist` bundle after analyzer or parser changes so GitHub Pages and the composite action can run it directly. See [MIT license](LICENSE) and [Babel license](dist/BABEL-LICENSE).
