<?php
use Kirby\Cms\App;
use Kirby\Filesystem\F;

load([
	'Rasteiner\GlobalProp\HasWhenQuery' => 'src/lib/classes/HasWhenQuery.php'
], __DIR__);

App::plugin('rasteiner/whenquery', [
	'hooks' => [
		// Runs after all plugins register their fields so both core and
		// third-party field classes receive the `whenQuery` prop.
		'system.loadPlugins:after' => function () {
			$dir       = kirby()->root('cache') . '/rasteiner/whenquery';
			$namespace = 'Rasteiner\\GlobalProp\\Dynamic';
			$wrapped   = [];

			foreach (kirby()->extensions('fields') as $type => $class) {
				// Skip invalid entries or `final` classes that cannot be
				// extended in PHP.
				if (
					!is_string($class) ||
					!class_exists($class) ||
					(new ReflectionClass($class))->isFinal()
				) {
					continue;
				}

				// Hash the parent FQCN so the cached wrapper invalidates
				// automatically if a plugin updates its field class.
				$slug = preg_replace('/\W/', '_', $type);
				$name = 'Wrapped_' . $slug . '_' . substr(md5($class), 0, 8);
				$file = "$dir/$name.php";

				// Generate a lightweight subclass injecting `HasWhenQuery`
				if (!is_file($file)) {
					$code = <<<PHP
					<?php

					namespace $namespace;

					class $name extends \\$class
					{
						use \\Rasteiner\\GlobalProp\\HasWhenQuery;
					}

					PHP;

					F::write($file, $code);
				}

				require_once $file;
				$wrapped[$type] = "$namespace\\$name";
			}

			// Re-register all wrapped field classes.
			kirby()->extend(['fields' => $wrapped]);
		}
	]
]);
