import type { TOKEN_TYPE } from "./constants";

export type TokenType = (typeof TOKEN_TYPE)[keyof typeof TOKEN_TYPE];

/**
 * Represents a single lexical token produced by the Scanner, pairing its
 * token classification with the raw source text and parsed literal value.
 */
export class Token {
	type: TokenType;
	lexeme: string;
	literal: unknown;

	constructor(type: TokenType, lexeme: string, literal: unknown = null) {
		this.type = type;
		this.lexeme = lexeme;
		this.literal = literal;
	}

	/** Returns a readable debug representation of the token. */
	toString(): string {
		return `Token(${this.type}, ${this.lexeme}, ${String(this.literal)})`;
	}
}
