import stylistic from "@stylistic/eslint-plugin"
import parser from "@typescript-eslint/parser"

export default [
  { ignores: ["**/dist/**"] },
  {
    files: ["**/*.{mjs,ts}"],
    plugins: { "@stylistic": stylistic },
    rules: {
      curly: ["error", "all"],
      "@stylistic/max-statements-per-line": ["error", { max: 1 }],
      "@stylistic/padding-line-between-statements": [
        "error",
        { blankLine: "always", prev: "block-like", next: "*" },
        { blankLine: "always", prev: "*", next: "function" },
      ],
      "max-statements": ["error", 40],
      complexity: ["error", { max: 15, variant: "modified" }],
    },
  },
  // Browser scenarios include the user actions and their assertions in sequence.
  { files: ["**/test/browser.mjs", "site/test.mjs"], rules: { "max-statements": ["error", 60] } },
  { files: ["**/*.ts"], languageOptions: { parser } },
]
