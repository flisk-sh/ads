import kit from './kit/lint/config.js';

// e2e/out is the built Worker that the browser test runs.
export default [{ ignores: ['e2e/out/'] }, ...kit];
