import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const config = JSON.parse(readFileSync(new URL('../tsconfig.json', import.meta.url), 'utf8')) as {
  compilerOptions: { paths: Record<string, string[]> };
};
/** Development/test aliases share the compiler's source of truth; packed consumers have none. */
export const sourceAliases = Object.fromEntries(
  Object.entries(config.compilerOptions.paths).map(([key, paths]) => [
    key.replace(/\/\*$/, ''),
    fileURLToPath(new URL(`../${paths[0].replace(/\/\*$/, '')}`, import.meta.url)),
  ]),
);
