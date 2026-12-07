<?php

namespace Rasteiner\GlobalProp;

use Kirby\Cms\File;
use Kirby\Cms\Page;
use Kirby\Cms\Site;
use Kirby\Cms\User;
use Kirby\Reflection\Attributes\Prop;

/**
 * Adds the `whenQuery` blueprint option and exposes relevant model
 * metadata (`whenQueryModel`) to the Panel frontend for conditional
 * field visibility.
 */
trait HasWhenQuery
{
	/**
	 * The raw query expression defined in the field's blueprint.
	 */
	#[Prop]
	protected string|null $whenQuery = null;

	/**
	 * Serialized model properties exposed to queries via `_` prefixes
	 * (e.g., `_status`, `_role`, `_dimensions`).
	 */
	#[Prop]
	protected array $whenQueryModel = [];

	/**
	 * Returns the raw `whenQuery` expression.
	 */
	public function whenQuery(): string|null
	{
		return $this->whenQuery;
	}

	/**
	 * Builds the model context array sent to the Panel.
	 * Skips serialization when the field has no `whenQuery` configured.
	 */
	public function whenQueryModel(): array
	{
		if ($this->whenQuery === null) {
			return [];
		}

		$model = $this->model();

		return match (true) {
			$model instanceof Page => [
				'id'     => $model->id(),
				'status' => $model->status(),
				'title'  => $model->title()->value(),
			],
			$model instanceof File => [
				'extension'  => $model->extension(),
				'filename'   => $model->filename(),
				'mime'       => $model->mime(),
				'niceSize'   => $model->niceSize(),
				'template'   => $model->template(),
				'type'       => $model->type(),
				'url'        => $model->url(),
				'dimensions' => $model->dimensions()?->toArray(),
			],
			$model instanceof User => [
				'id'       => $model->id(),
				'email'    => $model->email(),
				'name'     => $model->name()->value(),
				'username' => $model->username(),
				'language' => $model->language(),
				'role'     => $model->role()->name(),
				'avatar'   => $model->avatar()?->url(),
				'account'  => $model->is($this->kirby()->user()),
			],
			$model instanceof Site => [
				'title' => $model->title()->value(),
			],
			default => [],
		};
	}
}
