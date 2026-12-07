import eslint from "@eslint/js";
import { defineConfig } from "eslint/config";
import yml from "eslint-plugin-yml";
import tseslint from "typescript-eslint";

export default defineConfig(
	{
		ignores: [
			// Composer dependencies
			"**/vendor/**",
			// Ignore the sandbox but still lint `sandbox/site/blueprints`.
			"sandbox/**",
			"!sandbox/site",
			"!sandbox/site/blueprints",
			"!sandbox/site/blueprints/**",
			// Built bundle output
			"index.js"
		]
	},

	// Base JavaScript recommended rules
	eslint.configs.recommended,

	// TypeScript rules (scoped to .ts files only)
	{
		files: ["**/*.ts"],
		extends: [tseslint.configs.recommended],
		rules: {
			// Enforce strict equality (=== / !==) unless explicitly opted out
			eqeqeq: "error",
			// Handled by TypeScript (`tsc --noEmit`) via tsconfig.json
			"no-undef": "off",
			// Allow `any` where dynamic runtime structures require it
			"@typescript-eslint/no-explicit-any": "off",
			// Allow short-circuit (`a && b()`) and ternary expressions as statements
			"@typescript-eslint/no-unused-expressions": [
				"error",
				{
					allowShortCircuit: true,
					allowTernary: true
				}
			],
			// Allow prefixed variables
			"@typescript-eslint/no-unused-vars": [
				"error",
				{
					argsIgnorePattern: "^_",
					caughtErrorsIgnorePattern: "^_"
				}
			]
		}
	},

	// Strict YAML 1.2 validation (aligns with Symfony YAML)
	yml.configs["flat/recommended"],
	{
		rules: {
			// Allow block scalars (`>` / `|`) and quoted strings in YAML where preferred
			"yaml/plain-scalar": "off"
		}
	}
);
