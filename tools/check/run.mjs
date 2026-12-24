// Every check in one go, in a few seconds:  node tools/check/run.mjs [an earlier version, to compare the ?v= numbers with; origin/main if left out]
// GitHub runs it on every pull request (.github/workflows/check.yml). The sign-in and saving test is separate: tools/cloud/test.cjs.
import {spawnSync} from 'node:child_process';

process.chdir(new URL('../../', import.meta.url).pathname);
const failed = [`node tools/finance/check.mjs`, `node tools/plan/check.mjs`, `node tools/noise/check.mjs`, `node tools/layout/check.mjs`, `node tools/layout/make-layout.cjs --check`, `node tools/check/tags.mjs ${process.argv[2] || 'origin/main'}`, `node tools/check/outside.mjs`,
  `npx --yes eslint@10.17.0 -c tools/check/eslint.config.mjs .`].filter(command => {
  console.log(`\n> ${command}`); const [program, ...words] = command.split(' ');
  return spawnSync(program, words, {stdio: 'inherit'}).status !== 0;
});
console.log(failed.length ? `\nFailed: ${failed.join(', ')}` : '\nAll checks passed');
process.exit(failed.length ? 1 : 0);
