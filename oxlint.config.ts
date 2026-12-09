import { defineConfig } from "oxlint";

export default defineConfig({
	// Enable TypeScript and Vue linting (YAML is validated via
	// `composer yamllint` until Oxlint supports YAML)
	// @see https://github.com/oxc-project/oxc/issues/18656
	plugins: ["typescript", "vue"],

	// Base JavaScript, TypeScript & Vue recommended correctness rules
	categories: {
		correctness: "error"
	},

	ignorePatterns: [
		// Composer dependencies
		"**/vendor/**",
		// Ignore the sandbox (blueprints are validated via `composer yamllint`)
		"sandbox/**",
		// Built bundle output from `pnpm build`
		"index.js"
	],

	rules: {
		// Enforce strict equality (=== / !==) unless explicitly opted out
		eqeqeq: "error",

		// Allow `any` where dynamic runtime structures require it
		"typescript/no-explicit-any": "off",

		// Allow explicit `| undefined` on optional parameters (matches previous ESLint setup)
		"typescript/no-duplicate-type-constituents": "off",

		// Allow short-circuit (`a && b()`) and ternary expressions as statements
		"no-unused-expressions": [
			"error",
			{
				allowShortCircuit: true,
				allowTernary: true
			}
		],

		// Allow underscore-prefixed unused parameters and caught errors
		"no-unused-vars": [
			"error",
			{
				argsIgnorePattern: "^_",
				caughtErrors: "all",
				caughtErrorsIgnorePattern: "^_"
			}
		]
	}
});
