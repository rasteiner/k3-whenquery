<?php

declare(strict_types = 1);

/**
 * Validates YAML files using Kirby's built-in Symfony YAML parser.
 *
 * Can be revisited once Oxlint adds native YAML support:
 * https://github.com/oxc-project/oxc/issues/18656
 */

require dirname(__DIR__) . '/vendor/autoload.php';

use Symfony\Component\Yaml\Exception\ParseException;
use Symfony\Component\Yaml\Yaml;

$root = dirname(__DIR__);
$iterator = new RecursiveIteratorIterator(
	new RecursiveDirectoryIterator($root, FilesystemIterator::SKIP_DOTS)
);

$errors = [];
$checked = 0;

foreach ($iterator as $file) {
	if (!$file->isFile()) {
		continue;
	}

	$relativePath = str_replace(
		'\\',
		'/',
		substr($file->getPathname(), strlen($root) + 1)
	);

	if (!preg_match('/\.ya?ml$/i', $relativePath)) {
		continue;
	}

	// Skip vendor/, node_modules/, and sandbox/ (except sandbox/site/blueprints/)
	$isIgnoredSandbox = str_starts_with($relativePath, 'sandbox/') &&
		!str_starts_with($relativePath, 'sandbox/site/blueprints/');

	if (
		str_starts_with($relativePath, 'vendor/') ||
		str_starts_with($relativePath, 'node_modules/') ||
		$isIgnoredSandbox
	) {
		continue;
	}

	$checked++;

	try {
		Yaml::parseFile(
			$file->getPathname(),
			Yaml::PARSE_EXCEPTION_ON_INVALID_TYPE
		);
	} catch (ParseException $e) {
		$errors[] = sprintf('%s: %s', $relativePath, $e->getMessage());
	}
}

if ($errors !== []) {
	foreach ($errors as $error) {
		fwrite(STDERR, $error . PHP_EOL);
	}
	exit(1);
}

echo sprintf('YAML check passed (%d files checked).' . PHP_EOL, $checked);
