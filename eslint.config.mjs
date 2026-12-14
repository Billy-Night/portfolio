import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";
import astro from "eslint-plugin-astro";
import prettier from "eslint-config-prettier/flat";
import globals from "globals";

export default defineConfig([
  // Generated files and test output
  {
    ignores: [
      "dist/**",
      ".astro/**",
      ".sanity/**",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
      "**/sanity.types.ts",
    ],
  },

  // JavaScript
  {
    files: ["**/*.{js,mjs,cjs}"],
    extends: [js.configs.recommended],
  },

  // TypeScript
  {
    files: ["**/*.{ts,mts,cts}"],
    extends: [js.configs.recommended, tseslint.configs.recommended],
  },

  // Astro frontmatter
  {
    files: ["**/*.astro"],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    rules: {
      "no-undef": "off",
    },
  },

  // Type-aware linting for standalone TypeScript
  {
    files: ["src/**/*.{ts,mts,cts}"],
    ignores: ["**/*.astro/**"],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  // Astro parser and recommended rules
  ...astro.configs.recommended,

  // Astro accessibility rules
  ...astro.configs["jsx-a11y-recommended"],

  // TypeScript and Astro-specific project rules
  {
    files: ["**/*.{ts,mts,cts,astro}"],
    rules: {
      "no-unused-vars": "off",
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          args: "all",
          argsIgnorePattern: "^_",
        },
      ],
    },
  },

  // Astro security
  {
    files: ["**/*.astro"],
    rules: {
      "astro/no-set-html-directive": "error",
    },
  },

  // Browser-side scripts
  {
    files: [
      "src/scripts/**/*.{js,ts}",
      "src/components/consent/**/*.js",
      "public/**/*.js",
      // These expressions are evaluated inside Chrome by the Node.js test tools.
      "scripts/dev/*_expr.js",
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },

  // Node.js configuration, utility scripts, and Netlify functions
  {
    files: [
      "*.config.{js,mjs,cjs,ts}",
      "scripts/**/*.{js,mjs,cjs,ts}",
      "netlify/functions/**/*.{js,mjs,cjs,ts}",
    ],
    ignores: ["scripts/dev/*_expr.js"],
    languageOptions: {
      globals: globals.node,
    },
  },

  // General project rules
  {
    rules: {
      "no-debugger": "error",
      "no-var": "error",
      "prefer-const": "error",
      eqeqeq: ["error", "always"],
      "no-alert": "error",
    },
    linterOptions: {
      reportUnusedDisableDirectives: "error",
      reportUnusedInlineConfigs: "error",
    },
  },

  // Disable rules that conflict with Prettier
  prettier,
]);
