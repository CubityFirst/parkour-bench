// Runs the TypeScript tests through Vite's own module pipeline, so the project
// needs no separate test runner.
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
// Name one or more suites to run only those, e.g. `npm test -- route`.
const wanted = process.argv.slice(2);
const suites = ['movement', 'route'].filter((name) => wanted.length === 0 || wanted.includes(name));
let failed = suites.length ? 0 : 1;
try {
  for (const suite of suites) {
    const { default: tests } = await server.ssrLoadModule(`/tests/${suite}.test.ts`);
    for (const [name, test] of Object.entries(tests)) {
      try {
        const note = await test();
        console.log(`  ok    ${name}${note ? `  (${note})` : ''}`);
      } catch (error) {
        failed++;
        console.log(`  FAIL  ${name}\n        ${error.message}`);
      }
    }
  }
} finally {
  await server.close();
}
console.log(failed ? `\n${failed} failed` : '\nAll passed');
process.exit(failed ? 1 : 0);
