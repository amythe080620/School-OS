import tseslint from "typescript-eslint";

/**
 * Task 1.11 (Foundation Lock): this package had a typecheck script but
 * no lint script at all - npm run lint at the root never actually
 * linted it. Minimal, pure-TypeScript config (no React/Next.js plugins
 * needed - this package has no JSX).
 */
export default tseslint.config(tseslint.configs.recommended, {
  rules: {
    "@typescript-eslint/no-unused-vars": "warn",
  },
});
