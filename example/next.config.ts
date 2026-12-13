import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

// A test app for the package: every feature on one small site. It runs on the
// repo's own node_modules (one React, one Next) and imports the package's
// source by its name (tsconfig.json, paths). Not shipped to npm.
const config: NextConfig = {
  typedRoutes: true,
  turbopack: { root: fileURLToPath(new URL('..', import.meta.url)) },
};

export default config;
