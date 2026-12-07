import type { App } from "vue";
import type { FormValues, WhenQueryField, PanelHelper } from "./types";
import { useWhenQuery } from "./composables/useWhenQuery";

export function whenQueryPlugin(app: App) {
	const { isFieldVisible } = useWhenQuery();

	const helper = app.config.globalProperties.$helper as PanelHelper;

	const origIsVisible = helper.field.isVisible;

	helper.field.isVisible = function (
		this: unknown,
		field: WhenQueryField,
		values?: FormValues
	): boolean {
		if (!origIsVisible.call(this, field, values)) {
			return false;
		}

		return isFieldVisible(field, values);
	};
}
