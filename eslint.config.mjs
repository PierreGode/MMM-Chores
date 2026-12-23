import css from "@eslint/css";
import js from "@eslint/js";
import markdown from "@eslint/markdown";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";

export default defineConfig([
  globalIgnores(["certs/**", "docs/**"]),
  {
    files: ["**/*.css"],
    languageOptions: { tolerant: true },
    plugins: { css },
    language: "css/css",
    extends: ["css/recommended"],
    rules: {
      "css/no-important": "off",
      "css/no-invalid-properties": "off",
      "css/use-baseline": "off"
    }
  },
  {
    files: ["**/*.js", "**/*.mjs"],
    languageOptions: {
      ecmaVersion: "latest",
      globals: {
        ...globals.browser,
        ...globals.node,
        Log: "readonly",
        Module: "readonly",
        MM: "readonly",
        Chart: "readonly",
        LANGUAGES: "readonly",
        MMAdminTasks: "readonly",
        MMRewards: "readonly",
        Sortable: "readonly",
        filterVisibleAdminTasks: "readonly",
        bootstrap: "readonly",
        config: "readonly",
        settings: "writable"
      }
    },
    plugins: { js },
    extends: ["js/recommended"],
    rules: {
      "dot-notation": "error",
      eqeqeq: ["error", "always"],
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-new-func": "error",
      "no-return-await": "error",
      "no-throw-literal": "error",
      "no-var": "error",
      "prefer-const": "error",
      "prefer-promise-reject-errors": "error"
    }
  },
  {
    files: ["demo.config.js"],
    rules: { "no-redeclare": "off" }
  },
  {
    files: ["**/*.md"],
    plugins: { markdown },
    language: "markdown/gfm",
    extends: ["markdown/recommended"],
    rules: { "markdown/no-missing-label-refs": "off" }
  }
]);
