/**
 * Whole-graph structural integrity rules for dependency-cruiser.
 *
 * Architectural layer/bundle boundaries (engine, degub_bar, demos, L1..L4) are
 * enforced by `eslint.config.mjs` (`eslint-plugin-boundaries`) as the single
 * source of truth. This file intentionally avoids duplicating those rules and
 * checks only whole-graph invariants: runtime circular dependencies and orphan
 * source files.
 *
 * @type {import('dependency-cruiser').IConfiguration}
 */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment:
        'Prevent runtime circular dependency cycles across engine, debug bar, and demos.',
      from: {},
      to: {
        circular: true,
        viaOnly: {
          dependencyTypesNot: ['type-only'],
        },
      },
    },
    {
      name: 'no-orphans',
      severity: 'error',
      comment:
        'Flag unreferenced source files that are not reachable from any application or library entrypoint.',
      from: {
        orphan: true,
        pathNot: [
          '(^|/)\\.[^/]+\\.(js|cjs|mjs|ts|json)$',
          '\\.d\\.ts$',
          '^demos/html5_launcher/main\\.ts$',
          '^engine/index\\.ts$',
          '^degub_bar/index\\.ts$',
          '^scripts/',
        ],
      },
      to: {},
    },
  ],
  options: {
    doNotFollow: {
      path: ['node_modules', 'dist'],
    },
    tsPreCompilationDeps: 'specify',
    tsConfig: {
      fileName: 'tsconfig.json',
    },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      mainFields: ['module', 'main', 'types', 'typings'],
    },
    reporterOptions: {
      text: {
        highlightFocused: true,
      },
    },
  },
};
