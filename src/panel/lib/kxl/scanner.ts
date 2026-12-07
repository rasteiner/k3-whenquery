import type { TokenType } from "./tokens";
import { TOKEN_TYPE } from "./constants";
import { Token } from "./tokens";

/**
 * Lexical analyzer (tokenizer) that converts a raw KXL query string into a
 * flat sequence of `Token` objects ending with `TOKEN_TYPE.EOF`.
 */
export class Scanner {
	source: string;
	tokens: Token[] = [];
	start = 0;
	current = 0;

	constructor(source: string) {
		this.source = source;
	}

	/** Scans the entire source string and returns the resulting token list. */
	public scanTokens(): Token[] {
		this.tokens = [];
		this.start = 0;
		this.current = 0;

		while (!this.isAtEnd()) {
			this.start = this.current;
			this.scanToken();
		}

		this.tokens.push(new Token(TOKEN_TYPE.EOF, "", null));
		return this.tokens;
	}

	/** Reads the next character(s) from `source` and emits a single token. */
	private scanToken(): void {
		const c = this.advance();
		switch (c) {
			case "(":
				this.addToken(TOKEN_TYPE.LEFT_PAREN);
				break;
			case ")":
				this.addToken(TOKEN_TYPE.RIGHT_PAREN);
				break;
			case "{":
				this.addToken(TOKEN_TYPE.LEFT_BRACE);
				break;
			case "}":
				this.addToken(TOKEN_TYPE.RIGHT_BRACE);
				break;
			case "[":
				this.addToken(TOKEN_TYPE.LEFT_BRACKET);
				break;
			case "]":
				this.addToken(TOKEN_TYPE.RIGHT_BRACKET);
				break;
			case ",":
				this.addToken(TOKEN_TYPE.COMMA);
				break;
			case ".":
				this.addToken(TOKEN_TYPE.DOT);
				break;
			case "+":
				this.addToken(TOKEN_TYPE.PLUS);
				break;
			case "*":
				this.addToken(TOKEN_TYPE.STAR);
				break;
			case "-":
				this.addToken(TOKEN_TYPE.MINUS);
				break;
			case "%":
				this.addToken(TOKEN_TYPE.MOD);
				break;
			case "$":
				this.addToken(
					this.match("1") ? TOKEN_TYPE.PREVIOUS : TOKEN_TYPE.CURRENT
				);
				break;
			case ":":
				this.addToken(
					this.match(":") ? TOKEN_TYPE.DOUBLE_COLON : TOKEN_TYPE.COLON
				);
				break;
			case "=":
				this.addToken(this.match("~") ? TOKEN_TYPE.SEARCH : TOKEN_TYPE.EQUAL);
				break;
			case "?":
				this.addToken(
					this.match("?") ? TOKEN_TYPE.DOUBLE_QUESTION : TOKEN_TYPE.QUESTION
				);
				break;
			case "!":
				this.addToken(
					this.match("=") ? TOKEN_TYPE.BANG_EQUAL : TOKEN_TYPE.BANG
				);
				break;
			case ">":
				this.addToken(
					this.match("=") ? TOKEN_TYPE.GREATER_EQUAL : TOKEN_TYPE.GREATER
				);
				break;
			case "<":
				this.addToken(
					this.match("=") ? TOKEN_TYPE.LESS_EQUAL : TOKEN_TYPE.LESS
				);
				break;

			case "|":
				if (this.match("|")) {
					this.addToken(TOKEN_TYPE.OR);
				} else {
					this.error("Invalid token");
				}
				break;
			case "&":
				if (this.match("&")) {
					this.addToken(TOKEN_TYPE.AND);
				} else {
					this.error("Invalid token");
				}
				break;
			case '"':
				this.string('"');
				break;
			case "'":
				this.string("'");
				break;
			case "/": {
				// Treat '/' as division after a value token; otherwise scan a regex.
				const prev = this.tokens[this.tokens.length - 1];
				if (prev) {
					if (
						prev.type === TOKEN_TYPE.IDENTIFIER ||
						prev.type === TOKEN_TYPE.NUMBER ||
						prev.type === TOKEN_TYPE.STRING ||
						prev.type === TOKEN_TYPE.RIGHT_BRACKET ||
						prev.type === TOKEN_TYPE.RIGHT_PAREN ||
						prev.type === TOKEN_TYPE.TRUE ||
						prev.type === TOKEN_TYPE.FALSE ||
						prev.type === TOKEN_TYPE.NULL
					) {
						this.addToken(TOKEN_TYPE.SLASH);
					} else {
						this.regex();
					}
				}

				break;
			}

			case " ":
			case "\t":
				break;
			case "\r":
			case "\n":
				this.error("New line not allowed");
			// falls through
			case "\0":
				break;
			default:
				if (this.isDigit(c)) {
					this.number();
				} else if (this.isAlpha(c)) {
					this.identifier();
				} else {
					this.error(`Unexpected character ${c}`);
				}
		}
	}

	// --- Literal & Complex Token Scanners ---

	/**
	 * Scans an identifier or reserved keyword (`true`, `false`, `null`),
	 * allowing `$` as a valid identifier character.
	 */
	private identifier(): void {
		while (this.isAlphaNumeric(this.peek())) {
			this.advance();
		}

		const text = this.source.substring(this.start, this.current);
		let type: TokenType = TOKEN_TYPE.IDENTIFIER;
		if (text === "null") {
			type = TOKEN_TYPE.NULL;
		} else if (text === "true") {
			type = TOKEN_TYPE.TRUE;
		} else if (text === "false") {
			type = TOKEN_TYPE.FALSE;
		}

		this.addToken(type);
	}

	/** Scans an integer or floating-point numeric literal. */
	private number(): void {
		while (this.isDigit(this.peek())) {
			this.advance();
		}

		if (this.peek() === "." && this.isDigit(this.peekNext())) {
			this.advance();

			while (this.isDigit(this.peek())) {
				this.advance();
			}
		}

		this.addToken(
			TOKEN_TYPE.NUMBER,
			Number(this.source.substring(this.start, this.current))
		);
	}

	/**
	 * Scans a single- or double-quoted string literal and unescapes
	 * `\n`, `\r`, `\t`, `\\`, and the matching quote character.
	 */
	private string(terminator: string): void {
		let value = "";
		let prev = "";

		while (!this.isAtEnd()) {
			const c = this.peek();
			if (prev === "\\") {
				switch (c) {
					case "n":
						value += "\n";
						break;
					case "r":
						value += "\r";
						break;
					case "t":
						value += "\t";
						break;
					case "\\":
						value += "\\";
						break;
					case terminator:
						value += terminator;
						break;
					default:
						this.error(`Invalid escape sequence \\${c}`);
				}
			} else {
				if (c === terminator) break;
				value += c;
			}
			prev = c;
			this.advance();
		}

		if (this.isAtEnd()) {
			this.error("Unterminated string");
		}

		this.advance();
		this.addToken(TOKEN_TYPE.STRING, value);
	}

	// --- Cursor & Character Helpers ---

	/** Consumes the next character only if it matches `expected`. */
	private match(expected: string): boolean {
		if (this.isAtEnd()) return false;
		if (this.source.charAt(this.current) !== expected) return false;

		this.current++;
		return true;
	}

	/** Returns the current unconsumed character without advancing. */
	private peek(): string {
		if (this.isAtEnd()) return "\0";
		return this.source.charAt(this.current);
	}

	/** Returns one character past the current cursor without advancing. */
	private peekNext(): string {
		if (this.current + 1 >= this.source.length) return "\0";
		return this.source.charAt(this.current + 1);
	}

	/** Returns true if `c` is an ASCII letter, underscore, or `$`. */
	private isAlpha(c: string): boolean {
		return (c >= "a" && c <= "z") || (c >= "A" && c <= "Z") || c === "_";
	}

	/** Returns true if `c` is alphanumeric or `_` / `$`. */
	private isAlphaNumeric(c: string): boolean {
		return this.isAlpha(c) || this.isDigit(c);
	}

	/** Returns true if `c` is an ASCII digit (`0`–`9`). */
	private isDigit(c: string): boolean {
		return c >= "0" && c <= "9";
	}

	/** Returns true when the cursor has reached the end of `source`. */
	private isAtEnd(): boolean {
		return this.current >= this.source.length;
	}

	/** Consumes and returns the current character, advancing `current`. */
	private advance(): string {
		this.current++;
		return this.source.charAt(this.current - 1);
	}

	/** Emits a new `Token` spanning `start..current` into `this.tokens`. */
	private addToken(type: TokenType, literal: unknown = null): void {
		const text = this.source.substring(this.start, this.current);
		this.tokens.push(new Token(type, text, literal));
	}

	/**
	 * Scans a `/pattern/flags` regular expression literal until the closing
	 * unescaped `/` and trailing flags (`i`, `g`, `s`, `m`, `u`, `y`).
	 */
	private regex(): void {
		while (true) {
			const c = this.peek();
			if (this.isAtEnd()) {
				return this.error("Unterminated regex");
			}
			if (c === "\\" && this.peekNext() === "/") {
				this.advance();
			} else if (c === "/") {
				this.advance();
				break;
			}
			this.advance();
		}

		const text = this.source.substring(this.start + 1, this.current - 1);

		// parse flags
		const flags: string[] = [];
		while (true) {
			const flag = this.peek();
			if (
				flag === "i" ||
				flag === "g" ||
				flag === "s" ||
				flag === "m" ||
				flag === "u" ||
				flag === "y"
			) {
				flags.push(this.advance());
			} else {
				break;
			}
		}

		this.addToken(TOKEN_TYPE.REGEX, new RegExp(text, flags.join("")));
	}

	/** Throws a formatted `[Syntax error]` exception. */
	private error(message: string): never {
		throw new Error(`[Syntax error] ${message}`);
	}
}
