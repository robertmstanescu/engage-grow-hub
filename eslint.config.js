import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      ".oj-cache",
      "dist",
      "supabase/functions/mcp/index.ts",
      // Lovable's own auto-generated preview-auth broker ("do not edit
      // it directly"); the bot rewrites it and it does not follow our lint.
      "src/integrations/supabase/previewAuthStorage.ts",
    ],
  },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      "@typescript-eslint/no-unused-vars": "off",
      // Ratchet, not a free pass: `lint` runs with `--max-warnings` pinned
      // at the current count (see package.json), so this number can only
      // go down. Flip back to "error" once the count is under ~50.
      "@typescript-eslint/no-explicit-any": "warn",
    },
  },
);
