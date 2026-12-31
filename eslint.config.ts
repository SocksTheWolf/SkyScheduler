import js from "@eslint/js";
//@ts-expect-error - missing types on lint config
import baseConfig from "@hono/eslint-config";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";
import { configObject } from "./jsrules.config";

export default defineConfig([
  globalIgnores([
    ".wrangler/**",
    ".github/**",
    ".vscode/**",
    "bin/dist/**",
    "dist/**",
    "migrations/**",
    "src/@types/**",
    "*.config.ts",
    "assets/dep/**",
    "assets/js/min/**",
  ]),
  // ESLint for Typescript
  {
    files: ["src/**", "bin/**"],
    plugins: { js },
    extends: ["js/recommended", tseslint.configs.strictTypeChecked, baseConfig],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      curly: "off",
      // hono gets
      "@typescript-eslint/no-unsafe-assignment": "off",
      // necessary for valid, uuidValid, has, isEmpty, etc
      "@typescript-eslint/no-non-null-assertion": "off",
      // turn off these conditions, because we use undefined to make attributes dynamically be removed
      "@typescript-eslint/no-unnecessary-condition": "off",
      // ts ignore annoyances
      "@typescript-eslint/ban-ts-comment": "off",
      // ignore inferred types
      "@typescript-eslint/no-unnecessary-type-annotations": "off",
      // probably need to configure this better, but a lot of wrangler/env injections need to use array access
      // usually during builds or tsx
      "@typescript-eslint/dot-notation": "warn",
      // this seems to just be generally bad at detecting
      "@typescript-eslint/no-unsafe-class-instance-assignment": "off",
    },
  },
  // ESLint for website JS
  {
    files: ["assets/js/**.js"],
    plugins: { js },
    extends: ["js/recommended"],
    languageOptions: { sourceType: "commonjs", globals: { ...globals.browser, ...configObject } },
    rules: {
      "no-control-regex": "off",
      "no-unused-vars": "off",
      "no-useless-escape": ["error", { allowRegexCharacters: ["-", ".", ":"] }],
    },
  },
]);
