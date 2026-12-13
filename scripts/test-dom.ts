// One DOM (happy-dom) for the whole test run, loaded before every test file
// (bunfig.toml, test.preload). Once, not per file: react-dom's scheduler
// keeps the window it found when it first loaded, so a second window would
// never run its scheduled work. Not in src/, so the package does not ship it.
import { GlobalRegistrator } from '@happy-dom/global-registrator';

GlobalRegistrator.register({ url: 'https://example.test/start' });
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
