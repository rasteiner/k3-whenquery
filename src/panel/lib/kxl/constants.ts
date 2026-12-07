/**
 * Runtime token identifiers used by the Scanner, Parser, and Interpreter.
 * Numeric values match the original sequential TokenType enum for compatibility.
 */
export const TOKEN_TYPE = {
	// Single-character delimiters & arithmetic operators
	LEFT_PAREN: 0,
	RIGHT_PAREN: 1,
	COMMA: 2,
	DOT: 3,
	MINUS: 4,
	PLUS: 5,
	SLASH: 6,
	STAR: 7,
	LEFT_BRACE: 8,
	RIGHT_BRACE: 9,
	COLON: 10,
	LEFT_BRACKET: 11,
	RIGHT_BRACKET: 12,
	MOD: 13,

	// One- or two-character comparison, logical, and query-specific operators
	BANG: 14, // !
	BANG_EQUAL: 15, // !=
	GREATER: 16, // >
	GREATER_EQUAL: 17, // >=
	LESS: 18, // <
	LESS_EQUAL: 19, // <=
	QUESTION: 20, // ?  (ternary condition)
	DOUBLE_QUESTION: 21, // ?? (fallback / nullish coalescing)
	CURRENT: 22, // $  (current item in array callbacks)
	PREVIOUS: 23, // $1 (accumulated value in ::reduce)
	EQUAL: 24, // =  (loose equality check `==`)
	SEARCH: 25, // =~ (substring, modulo, regex, or array inclusion match)

	// Two-character logical & pipeline operators
	OR: 26, // ||
	AND: 27, // &&
	DOUBLE_COLON: 28, // :: (array pipeline operator prefix)

	// Literals & identifiers
	IDENTIFIER: 29,
	STRING: 30,
	NUMBER: 31,
	REGEX: 32,

	// Keywords & sentinels
	NULL: 33,
	TRUE: 34,
	FALSE: 35,
	EOF: 36,
	ILLEGAL: 37
} as const;

/**
 * Built-in array pipeline methods invoked via `::`
 * (e.g., `items::filter($ > 10)`).
 */
export const ARRAY_OPERATORS = [
	"any",
	"all",
	"count",
	"filter",
	"map",
	"reduce"
] as const;
