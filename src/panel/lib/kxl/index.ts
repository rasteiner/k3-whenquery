import type { ContextLookup } from "./types";
import { Interpreter } from "./interpreter";
import { KXLParser } from "./parser";
import { Scanner } from "./scanner";

/**
 * Scans, parses, and evaluates a KXL expression string against `context`.
 */
export function run(context: ContextLookup, code: string) {
	const scanner = new Scanner(code);
	const tokens = scanner.scanTokens();
	const parser = new KXLParser(tokens);
	const ast = parser.expression();

	// `parser.expression()` stops as soon as one valid expression ends.
	// If tokens remain (e.g. `1 + 2 3` or `a == b`), reject the trailing input.
	if (!parser.isAtEnd()) {
		parser.error(`Unexpected token "${parser.peek()?.lexeme}"`);
	}

	const interpreter = new Interpreter(context);
	return interpreter.visit(ast);
}

export default run;

export { ARRAY_OPERATORS, TOKEN_TYPE } from "./constants";
export { Interpreter } from "./interpreter";
export { KXLParser, Parser } from "./parser";
export { Scanner } from "./scanner";
export { Token } from "./tokens";
export type * from "./types";
