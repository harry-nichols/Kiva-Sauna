// Faults a quick read can miss: a name that exists nowhere, an import nobody uses, a line that can never run, a let that never changes. Style is left alone.
// run.mjs runs it with the other checks. By itself, from the top folder: npx eslint -c tools/check/eslint.config.mjs .
const names = text => Object.fromEntries(text.split(/\s+/).map(n => [n, 'readonly']));
const BROWSER = names(`Blob CSS ClipboardItem CustomEvent Element Event File Image MutationObserver ResizeObserver URL URLSearchParams
 addEventListener cancelAnimationFrame clearTimeout console createImageBitmap devicePixelRatio dispatchEvent document fetch innerHeight innerWidth
 localStorage location matchMedia navigator performance requestAnimationFrame sessionStorage setInterval setTimeout window maplibregl`);
const rules = Object.fromEntries(`no-undef no-unreachable no-dupe-keys no-dupe-else-if no-duplicate-case no-redeclare no-self-assign no-const-assign
 no-func-assign no-import-assign no-useless-assignment no-constant-condition no-constant-binary-expression no-unsafe-optional-chaining
 no-loss-of-precision use-isnan valid-typeof`.split(/\s+/).map(r => [r, 'error']));
rules['no-unused-vars'] = ['error', {args: 'after-used', caughtErrors: 'none'}]; rules['prefer-const'] = ['error', {destructuring: 'all'}];
// The scripts written straight into a page, each with blanks for everything before it, so that line and column numbers are the page's own
const inPage = {meta: {name: 'in-page'}, postprocess: lists => lists.flat(), preprocess: t => [...t.matchAll(/(?<=<script type="module">)[^]*?(?=<\/script>)/g)]
  .map((m, i) => ({text: t.slice(0, m.index).replace(/./g, ' ') + m[0], filename: i + '.mjs'}))};

export default [
  {files: ['index.html'], processor: inPage},
  {files: ['**/*.js', '**/*.mjs'], languageOptions: {globals: BROWSER}, rules},
  {files: ['tools/**/*.mjs'], languageOptions: {globals: names('Buffer process structuredClone')}},
  {files: ['tools/**/*.cjs'], rules: {...rules, 'no-undef': 'off'}}   // half of their code runs inside a page
];
