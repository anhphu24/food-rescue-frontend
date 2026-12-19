// Keep Vite's TypeScript transform and the existing node:test suites.
import { createServer } from 'vite';

const modules = [
  'src/utils/demoRules.test.ts',
  'src/utils/authNavigation.test.ts',
  'src/utils/foodRescueLogic.test.ts',
  'src/api/acquisition.test.ts',
];

const args = process.argv.slice(2);
let selected = modules;
if (args.length) {
  if (args.length !== 2 || args[0] !== '--file' || !modules.includes(args[1])) {
    console.error('Usage: npm test -- [--file src/path/to/existing.test.ts]');
    process.exit(2);
  }
  selected = [args[1]];
}

const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true, entries: [], include: [] },
  server: { middlewareMode: true },
});
try {
  for (const file of selected) {
    await server.ssrLoadModule(`/${file}`);
  }
} finally {
  await server.close();
}
