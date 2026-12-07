<?php

use Kirby\Cms\App;
use Kirby\Panel\Panel;

App::plugin('k-plugin/sandbox', [
	'hooks' => [
		'system.loadPlugins:after' => function () {
			$kirby = App::instance();

			$kirby->extend([
				'areas' => [
					'login' => fn () => [
						'views' => [
							'login' => [
								'pattern' => 'login',
								'auth' => false,
								'action' => function () use ($kirby) {
									if ($kirby->user() === null) {
										$kirby->users()->role('admin')->first()?->loginPasswordless([
											'long' => true,
										]);
									}

									Panel::go('site');
								},
							],
						],
					],
				],
			], $kirby->plugin('k-plugin/sandbox'));
		},
	],
]);
