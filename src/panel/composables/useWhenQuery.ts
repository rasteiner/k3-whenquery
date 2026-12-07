import type { FormValues, PanelVersions, WhenQueryField } from "../types";
import { usePanel } from "kirbyuse";
import { run as runQuery } from "../lib/kxl";

/**
 * Evaluates `whenQuery` expressions against the active Panel form values
 * and serialized model metadata (`whenQueryModel`).
 */
export function useWhenQuery() {
	const panel = usePanel();

	/**
	 * Determines whether a Panel field should be visible based on its `whenQuery`
	 * prop.
	 * Defaults to `true` when no query is defined or if evaluation fails.
	 */
	function isFieldVisible(field: WhenQueryField, values?: FormValues): boolean {
		const query = field.whenQuery?.trim();

		if (!query) {
			return true;
		}

		// Merge saved content (`latest`) with unsaved form edits (`changes`)
		// so top-level fields remain accessible even when nested inside blocks/structures.
		const versions = panel.view?.props?.versions as PanelVersions | undefined;
		const globalValues: FormValues = {
			...versions?.latest,
			...versions?.changes
		};

		const modelData = field.whenQueryModel ?? {};

		// Resolve variable references inside the expression:
		// - `_prop` reads from `whenQueryModel` (e.g., `_status`, `_role`, `_dimensions`)
		// - `fieldName` checks local sibling `values` first, then falls back to `globalValues`
		const context = (name: string): unknown => {
			if (name.startsWith("_")) {
				return modelData[name.slice(1)];
			}

			const key = name.toLowerCase();
			return values?.[key] ?? globalValues[key];
		};

		try {
			return Boolean(runQuery(context, query));
		} catch (_error) {
			// console.warn(`[when-query] Error evaluating "${query}":`, error);
			return true;
		}
	}

	return {
		isFieldVisible
	};
}
