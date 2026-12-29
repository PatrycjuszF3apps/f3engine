import tsParser from '@typescript-eslint/parser';
import boundaries from 'eslint-plugin-boundaries';

/**
 * Minimal ESLint Flat Config dedicated exclusively to architectural boundary
 * enforcement (`boundaries/dependencies`).
 *
 * Formatting and single-file lint rules are handled by Biome (`biome.json`),
 * while whole-graph circular/orphan checks are handled by dependency-cruiser
 * (`.dependency-cruiser.cjs`).
 */
export default [
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'engine/l1_infrastructure/fonts/*Font.ts',
    ],
  },
  {
    files: [
      'engine/**/*.ts',
      'degub_bar/**/*.ts',
      'demos/**/*.ts',
      'scripts/**/*.ts',
    ],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
      },
    },
    linterOptions: {
      reportUnusedDisableDirectives: 'off',
    },
    plugins: {
      boundaries,
    },
    settings: {
      'import/resolver': {
        typescript: {
          alwaysTryTypes: true,
          project: './tsconfig.json',
        },
      },
      'boundaries/include': [
        'engine/**/*.ts',
        'degub_bar/**/*.ts',
        'demos/**/*.ts',
        'demos/**/*.json',
        'scripts/**/*.ts',
      ],
      'boundaries/elements': [
        // --- Core Engine (4-Layer DDD + DI Kernel + Root Entry Folder) ---
        { type: 'engine-di', pattern: 'engine/di' },
        { type: 'engine-l1', pattern: 'engine/l1_infrastructure' },
        { type: 'engine-l2', pattern: 'engine/l2_runtime' },
        { type: 'engine-l3', pattern: 'engine/l3_interaction' },
        { type: 'engine-l4', pattern: 'engine/l4_domain' },
        { type: 'engine-root', pattern: 'engine' },

        // --- Standalone HTML Debug Bar ---
        { type: 'debug-bar', pattern: 'degub_bar' },

        // --- Self-Contained Reference Demos (Isolated per <demoId>) ---
        {
          type: 'demo-l1',
          pattern: 'demos/games/*/l1_infrastructure',
          capture: ['demoId'],
        },
        {
          type: 'demo-l2',
          pattern: 'demos/games/*/l2_runtime',
          capture: ['demoId'],
        },
        {
          type: 'demo-l3',
          pattern: 'demos/games/*/l3_interaction',
          capture: ['demoId'],
        },
        {
          type: 'demo-l4',
          pattern: 'demos/games/*/l4_domain',
          capture: ['demoId'],
        },
        {
          type: 'demo-locales',
          pattern: 'demos/games/*/locales',
          capture: ['demoId'],
        },
        {
          type: 'demo-root',
          pattern: 'demos/games/*',
          capture: ['demoId'],
        },
        { type: 'demo-shared', pattern: 'demos/games' },

        // --- HTML5 Demo Launcher & CLI Scripts ---
        { type: 'launcher', pattern: 'demos/html5_launcher' },
        { type: 'scripts', pattern: 'scripts' },
      ],
      'boundaries/files': [
        {
          pattern: 'engine/l2_runtime/nodes/AppRootNode.ts',
          category: 'composition-root',
        },
        {
          pattern: 'demos/games/*/l2_runtime/*AppRootNode.ts',
          category: 'composition-root',
        },
        {
          pattern: 'engine/index.ts',
          category: 'public-entry',
        },
        {
          pattern: 'engine/version.ts',
          category: 'version',
        },
      ],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          message:
            'Architectural boundary violation: {{ from.element.types.[0] }} cannot import from {{ to.element.types.[0] }}.',
          policies: [
            // --- Engine DI Kernel: strictly self-contained ---
            {
              from: { element: { type: 'engine-di' } },
              allow: { to: { element: { type: 'engine-di' } } },
            },

            // --- Engine L1 Infrastructure: DI + L1 + engine/version.ts only ---
            {
              from: { element: { type: 'engine-l1' } },
              allow: {
                to: { element: { type: ['engine-di', 'engine-l1'] } },
              },
            },
            {
              from: { element: { type: 'engine-l1' } },
              allow: {
                to: {
                  element: { type: 'engine-root' },
                  file: { categories: 'version' },
                },
              },
            },

            // --- Engine L2 Runtime: DI + L1 + L2 (+ type-only L3 decorator reference) ---
            {
              from: { element: { type: 'engine-l2' } },
              allow: {
                to: {
                  element: { type: ['engine-di', 'engine-l1', 'engine-l2'] },
                },
              },
            },
            {
              from: { element: { type: 'engine-l2' } },
              allow: {
                to: { element: { type: 'engine-l3' } },
                dependency: { kind: 'type' },
              },
            },

            // --- Engine Composition Root (AppRootNode.ts): wires default L1..L4 registrars ---
            {
              from: {
                element: { type: 'engine-l2' },
                file: { categories: 'composition-root' },
              },
              allow: {
                to: {
                  element: {
                    type: [
                      'engine-di',
                      'engine-l1',
                      'engine-l2',
                      'engine-l3',
                      'engine-l4',
                    ],
                  },
                },
              },
            },

            // --- Engine L3 Interaction: DI + L1 + L2 + L3 (never L4) ---
            {
              from: { element: { type: 'engine-l3' } },
              allow: {
                to: {
                  element: {
                    type: ['engine-di', 'engine-l1', 'engine-l2', 'engine-l3'],
                  },
                },
              },
            },

            // --- Engine L4 Domain: strictly DI + L4 ---
            {
              from: { element: { type: 'engine-l4' } },
              allow: {
                to: { element: { type: ['engine-di', 'engine-l4'] } },
              },
            },

            // --- Engine Public Barrel (engine/index.ts): re-exports all engine layers ---
            {
              from: {
                element: { type: 'engine-root' },
                file: { categories: 'public-entry' },
              },
              allow: {
                to: {
                  element: {
                    type: [
                      'engine-di',
                      'engine-root',
                      'engine-l1',
                      'engine-l2',
                      'engine-l3',
                      'engine-l4',
                    ],
                  },
                },
              },
            },

            // --- Debug Bar: consumes ONLY engine/index.ts public API + own modules ---
            {
              from: { element: { type: 'debug-bar' } },
              allow: { to: { element: { type: 'debug-bar' } } },
            },
            {
              from: { element: { type: 'debug-bar' } },
              allow: {
                to: {
                  element: { type: 'engine-root' },
                  file: { categories: 'public-entry' },
                },
              },
            },

            // --- Shared Demo Session Contract: engine public API only ---
            {
              from: { element: { type: 'demo-shared' } },
              allow: {
                to: {
                  element: { type: 'engine-root' },
                  file: { categories: 'public-entry' },
                },
              },
            },

            // --- Demo Applications: engine public API + same-demo layer rules ---
            {
              from: {
                element: {
                  type: [
                    'demo-l1',
                    'demo-l2',
                    'demo-l3',
                    'demo-l4',
                    'demo-root',
                  ],
                },
              },
              allow: {
                to: {
                  element: { type: 'engine-root' },
                  file: { categories: 'public-entry' },
                },
              },
            },

            // Demo L1 Infrastructure: own L1 (+ type-only contracts from same demo L3/L4)
            {
              from: { element: { type: 'demo-l1' } },
              allow: {
                to: {
                  element: {
                    type: 'demo-l1',
                    captured: { demoId: '{{ from.captured.demoId }}' },
                  },
                },
              },
            },
            {
              from: { element: { type: 'demo-l1' } },
              allow: {
                to: {
                  element: {
                    type: ['demo-l3', 'demo-l4'],
                    captured: { demoId: '{{ from.captured.demoId }}' },
                  },
                },
                dependency: { kind: 'type' },
              },
            },

            // Demo L2 Runtime: same demo L1 + L2 (+ L3/L4 contracts injected into stage nodes)
            {
              from: { element: { type: 'demo-l2' } },
              allow: {
                to: {
                  element: {
                    type: ['demo-l1', 'demo-l2', 'demo-l3', 'demo-l4'],
                    captured: { demoId: '{{ from.captured.demoId }}' },
                  },
                },
              },
            },

            // Demo L3 Interaction: same demo L3 + locales (never L1/L4 implementation)
            {
              from: { element: { type: 'demo-l3' } },
              allow: {
                to: {
                  element: {
                    type: ['demo-l3', 'demo-locales'],
                    captured: { demoId: '{{ from.captured.demoId }}' },
                  },
                },
              },
            },

            // Demo L4 Domain: same demo L4 (+ type-only string IDs from same demo L3)
            {
              from: { element: { type: 'demo-l4' } },
              allow: {
                to: {
                  element: {
                    type: 'demo-l4',
                    captured: { demoId: '{{ from.captured.demoId }}' },
                  },
                },
              },
            },
            {
              from: { element: { type: 'demo-l4' } },
              allow: {
                to: {
                  element: {
                    type: 'demo-l3',
                    captured: { demoId: '{{ from.captured.demoId }}' },
                  },
                },
                dependency: { kind: 'type' },
              },
            },

            // Demo Entrypoint (demos/games/<demoId>/index.ts): same demo modules + shared session type only
            {
              from: { element: { type: 'demo-root' } },
              allow: {
                to: {
                  element: {
                    type: [
                      'demo-l1',
                      'demo-l2',
                      'demo-l3',
                      'demo-l4',
                      'demo-root',
                    ],
                    captured: { demoId: '{{ from.captured.demoId }}' },
                  },
                },
              },
            },
            {
              from: { element: { type: 'demo-root' } },
              allow: { to: { element: { type: 'demo-shared' } } },
            },

            // --- HTML5 Launcher: engine public API + debug bar + demo entrypoints & shared session ---
            {
              from: { element: { type: 'launcher' } },
              allow: {
                to: {
                  element: {
                    type: ['launcher', 'debug-bar', 'demo-root', 'demo-shared'],
                  },
                },
              },
            },
            {
              from: { element: { type: 'launcher' } },
              allow: {
                to: {
                  element: { type: 'engine-root' },
                  file: { categories: 'public-entry' },
                },
              },
            },

            // --- CLI Scripts: engine public/L1 utilities ---
            {
              from: { element: { type: 'scripts' } },
              allow: {
                to: { element: { type: ['scripts', 'engine-l1'] } },
              },
            },
            {
              from: { element: { type: 'scripts' } },
              allow: {
                to: {
                  element: { type: 'engine-root' },
                  file: { categories: 'public-entry' },
                },
              },
            },
          ],
        },
      ],
    },
  },
];
