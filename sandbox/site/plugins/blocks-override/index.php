<?php

use Kirby\Cms\App;
use Kirby\Form\Field\BlocksField;
use Kirby\Reflection\Attributes\Prop;

class CustomBlocksField extends BlocksField
{
	#[Prop]
	protected string|null $customProp = null;

	public function customProp(): string|null
	{
		return $this->customProp;
	}
}

App::plugin('k-plugin/blocks-override', [
	'fields' => [
		'blocks' => CustomBlocksField::class
	]
]);
