import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";

/**
 * Task 1.11 (Foundation Lock): this package had a typecheck script but
 * no lint script - a real, previously-flagged gap (Task 1.9's report
 * noted AuthProvider's refresh() uses the identical pattern that was
 * found buggy and fixed in admin-portal's screens, but was never
 * actually linted here). Includes eslint-plugin-react-hooks specifically
 * to check for that.
 */
export default tseslint.config(tseslint.configs.recommended, {
  plugins: { "react-hooks": reactHooks },
  rules: {
    "@typescript-eslint/no-unused-vars": "warn",
    ...reactHooks.configs.recommended.rules,
  },
});
