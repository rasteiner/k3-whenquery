/**
 * Key-value map of Panel form field names to their current values.
 */
export type FormValues = Record<string, unknown>;

/**
 * Subset of Kirby's global `$helper` object.
 */
export interface PanelHelper {
	field: {
		isVisible: (field: WhenQueryField, values?: FormValues) => boolean;
	};
}

/**
 * Saved (`latest`) and unsaved (`changes`) content states exposed on
 * `panel.view.props.versions`.
 */
export interface PanelVersions {
	changes?: FormValues;
	latest?: FormValues;
}

/**
 * Blueprint field definition enriched with `whenQuery` and serialized model
 * metadata.
 */
export interface WhenQueryField {
	whenQuery?: string | null;
	whenQueryModel?: Record<string, unknown>;
	[key: string]: unknown;
}
