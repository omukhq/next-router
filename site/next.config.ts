import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

// The package's site: live demos, the docs, and the test pages under /lab. It
// runs on the repo's own node_modules (one React, one Next) and imports the
// package's source by its name (tsconfig.json, paths). Not shipped to npm.
const config: NextConfig = {
  typedRoutes: true,
  turbopack: { root: fileURLToPath(new URL('..', import.meta.url)) },
};

export default config;
