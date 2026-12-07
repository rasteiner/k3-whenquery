import type { ExpressionNode } from "./ast";
import type { Token, TokenType } from "./tokens";
import type { ArrayOperator } from "./types";

import {
	ArrayExpression,
	ArrayOperation,
	ArrayReducer,
	Binary,
	ComputedMemberAccess,
	Current,
	Identifier,
	Literal,
	MemberAccess,
	NullishCoalescing,
	ObjectExpression,
	Property,
	Ternary,
	Unary
} from "./ast";
import { ARRAY_OPERATORS, TOKEN_TYPE } from "./constants";

/**
 * Generic recursive-descent token stream parser providing lookahead,
 * token matching, consumption, and syntax error helpers.
 */
export abstract class Parser {
	tokens: Token[];
	current: number;

	constructor(tokens: Token[]) {
		this.tokens = tokens;
		this.current = 0;
	}

	/**
	 * Consumes the current token if it matches `type`; otherwise throws a
	 * syntax error with `message`.
	 */
	consume(type: TokenType, message: string): Token {
		if (this.check(type)) {
			return this.advance();
		}

		this.error(message);
	}

	/** Consumes and returns the token if it matches any of `types`, else false. */
	match(...types: TokenType[]): Token | false {
		if (this.check(...types)) {
			return this.advance();
		}

		return false;
	}

	/** Returns true if the current token matches any of `types`. */
	check(...types: TokenType[]): boolean {
		if (this.isAtEnd()) return false;
		const currentType = this.tokens[this.current]?.type;
		return currentType !== undefined && types.includes(currentType);
	}

	/** Consumes and returns the current token, advancing the cursor. */
	advance(): Token {
		if (!this.isAtEnd()) {
			this.current++;
		}
		return this.previous();
	}

	/** Returns true when the cursor sits on `TOKEN_TYPE.EOF`. */
	isAtEnd(): boolean {
		return this.peek()?.type === TOKEN_TYPE.EOF;
	}

	/** Returns the current unconsumed token without advancing. */
	peek(): Token | undefined {
		return this.tokens[this.current];
	}

	/** Returns the token immediately following `peek()`, or null at EOF. */
	peekNext(): Token | null {
		if (this.isAtEnd()) return null;
		return this.tokens[this.current + 1] ?? null;
	}

	/** Returns the most recently consumed token. */
	previous(): Token {
		return this.tokens[this.current - 1]!;
	}

	/** Throws a formatted `[Syntax error]` exception. */
	error(message: string): never {
		throw new Error(message);
	}
}

/**
 * Recursive-descent parser for Kirby eXpression Language (KXL).
 * Grammar rules are ordered from lowest to highest operator precedence.
 */
export class KXLParser extends Parser {
	/** Top-level entry point for parsing a KXL expression. */
	expression(): ExpressionNode {
		return this.ternary();
	}

	/** Parses conditional ternary expressions (`cond ? ifTrue : ifFalse`). */
	ternary(): ExpressionNode {
		const expr = this.nullishCoalescing();

		if (this.match(TOKEN_TYPE.QUESTION)) {
			const trueExpr = this.ternary();
			this.consume(TOKEN_TYPE.COLON, "Expected : after ternary");
			const falseExpr = this.ternary();
			return new Ternary(expr, trueExpr, falseExpr);
		}

		return expr;
	}

	/** Parses fallback expressions (`left ?? right`). */
	nullishCoalescing(): ExpressionNode {
		const expr = this.logicalOr();

		if (this.match(TOKEN_TYPE.DOUBLE_QUESTION)) {
			const right = this.nullishCoalescing();
			return new NullishCoalescing(expr, right);
		}

		return expr;
	}

	/** Parses logical OR (`||`). */
	logicalOr(): ExpressionNode {
		let left = this.logicalAnd();

		while (this.match(TOKEN_TYPE.OR)) {
			const operator = this.previous();
			const right = this.logicalAnd();
			left = new Binary(left, operator, right);
		}

		return left;
	}

	/** Parses logical AND (`&&`). */
	logicalAnd(): ExpressionNode {
		let left = this.equality();

		while (this.match(TOKEN_TYPE.AND)) {
			const operator = this.previous();
			const right = this.equality();
			left = new Binary(left, operator, right);
		}

		return left;
	}

	/** Parses equality and search comparisons (`==`, `!=`, `=~`). */
	equality(): ExpressionNode {
		let expr = this.comparison();

		while (
			this.match(TOKEN_TYPE.BANG_EQUAL, TOKEN_TYPE.EQUAL, TOKEN_TYPE.SEARCH)
		) {
			const operator = this.previous();
			const right = this.comparison();
			expr = new Binary(expr, operator, right);
		}

		return expr;
	}

	/** Parses relational comparisons (`>`, `>=`, `<`, `<=`). */
	comparison(): ExpressionNode {
		let expr = this.addition();

		while (
			this.match(
				TOKEN_TYPE.GREATER,
				TOKEN_TYPE.GREATER_EQUAL,
				TOKEN_TYPE.LESS,
				TOKEN_TYPE.LESS_EQUAL
			)
		) {
			const operator = this.previous();
			const right = this.addition();
			expr = new Binary(expr, operator, right);
		}

		return expr;
	}

	/** Parses addition and subtraction (`+`, `-`). */
	addition(): ExpressionNode {
		let expr = this.multiplication();

		while (this.match(TOKEN_TYPE.MINUS, TOKEN_TYPE.PLUS)) {
			const operator = this.previous();
			const right = this.multiplication();
			expr = new Binary(expr, operator, right);
		}

		return expr;
	}

	/** Parses multiplication, division, and modulo (`*`, `/`, `%`). */
	multiplication(): ExpressionNode {
		let expr = this.unary();

		while (this.match(TOKEN_TYPE.SLASH, TOKEN_TYPE.STAR, TOKEN_TYPE.MOD)) {
			const operator = this.previous();
			const right = this.unary();
			expr = new Binary(expr, operator, right);
		}

		return expr;
	}

	/** Parses prefix unary operators (`!`, `-`). */
	unary(): ExpressionNode {
		if (this.match(TOKEN_TYPE.BANG, TOKEN_TYPE.MINUS)) {
			const operator = this.previous();
			const right = this.unary();
			return new Unary(operator, right);
		}

		return this.memberAccess();
	}

	/**
	 * Parses chained dot (`.prop`) and bracket (`[expr]`) member lookups
	 * after an array operation or primary expression.
	 */
	memberAccess(): ExpressionNode {
		let expr = this.arrayOperation();

		while (this.match(TOKEN_TYPE.DOT, TOKEN_TYPE.LEFT_BRACKET)) {
			if (this.previous().type === TOKEN_TYPE.DOT) {
				const property = this.consume(
					TOKEN_TYPE.IDENTIFIER,
					"Expected property name"
				);
				expr = new MemberAccess(expr, property.lexeme);
			} else {
				const property = this.expression();
				this.consume(
					TOKEN_TYPE.RIGHT_BRACKET,
					"Expected ] after property access"
				);
				expr = new ComputedMemberAccess(expr, property);
			}
		}

		return expr;
	}

	/**
	 * Parses chained array pipeline operators (`::any`, `::all`, `::count`,
	 * `::filter`, `::map`, `::reduce`).
	 */
	arrayOperation(): ExpressionNode {
		let expr = this.primary();

		while (this.match(TOKEN_TYPE.DOUBLE_COLON)) {
			const operator = this.consume(
				TOKEN_TYPE.IDENTIFIER,
				"Expected array operator after ::"
			);

			if (ARRAY_OPERATORS.includes(operator.lexeme as ArrayOperator)) {
				this.consume(
					TOKEN_TYPE.LEFT_PAREN,
					"Expected ( after array operator type"
				);
				const body = this.expression();

				if (operator.lexeme === "reduce") {
					let initialValue: ExpressionNode | undefined;
					if (this.match(TOKEN_TYPE.COMMA)) {
						initialValue = this.expression();
					}
					expr = new ArrayReducer(expr, body, initialValue);
				} else {
					expr = new ArrayOperation(
						expr,
						operator.lexeme as Exclude<ArrayOperator, "reduce">,
						body
					);
				}

				this.consume(
					TOKEN_TYPE.RIGHT_PAREN,
					"Expected ) after array operator body"
				);
			} else {
				this.error(`Unknown array operator "${operator.lexeme}"`);
			}
		}

		return expr;
	}

	/** Parses literals, identifiers, `$` / `$1`, groups `( ... )`, arrays, objects. */
	primary(): ExpressionNode {
		if (this.match(TOKEN_TYPE.FALSE)) return new Literal(false);
		if (this.match(TOKEN_TYPE.TRUE)) return new Literal(true);
		if (this.match(TOKEN_TYPE.NULL)) return new Literal(null);
		if (this.match(TOKEN_TYPE.NUMBER))
			return new Literal(this.previous().literal);
		if (this.match(TOKEN_TYPE.STRING))
			return new Literal(this.previous().literal);
		if (this.match(TOKEN_TYPE.REGEX))
			return new Literal(this.previous().literal);

		if (this.match(TOKEN_TYPE.CURRENT)) return new Current();
		if (this.match(TOKEN_TYPE.PREVIOUS)) return new Current(1);

		if (this.match(TOKEN_TYPE.LEFT_PAREN)) {
			const expr = this.expression();
			this.consume(TOKEN_TYPE.RIGHT_PAREN, "Expect ) after expression");
			return expr;
		}

		if (this.match(TOKEN_TYPE.LEFT_BRACKET)) {
			return this.array();
		}

		if (this.match(TOKEN_TYPE.LEFT_BRACE)) {
			return this.object();
		}

		if (this.match(TOKEN_TYPE.IDENTIFIER)) {
			return new Identifier(this.previous().lexeme);
		}

		return new Literal(true);
	}

	/** Parses an array literal (`[el1, el2, ...]`) with optional trailing comma. */
	array(): ArrayExpression {
		const elements: ExpressionNode[] = [];

		if (!this.check(TOKEN_TYPE.RIGHT_BRACKET)) {
			while (!this.check(TOKEN_TYPE.RIGHT_BRACKET)) {
				elements.push(this.expression());

				if (this.match(TOKEN_TYPE.COMMA)) {
					continue;
				}

				break;
			}
		}

		this.consume(TOKEN_TYPE.RIGHT_BRACKET, "Expect ] after array");
		return new ArrayExpression(elements);
	}

	/** Parses an object literal (`{ key: val, ... }`) with identifier/string keys. */
	object(): ObjectExpression {
		const properties: Property[] = [];

		if (!this.check(TOKEN_TYPE.RIGHT_BRACE)) {
			while (!this.check(TOKEN_TYPE.RIGHT_BRACE)) {
				let name: string;

				if (this.match(TOKEN_TYPE.IDENTIFIER)) {
					name = this.previous().lexeme;
				} else if (this.match(TOKEN_TYPE.STRING)) {
					name = String(this.previous().literal);
				} else {
					this.error("Expect property name");
				}

				this.consume(TOKEN_TYPE.COLON, "Expect : after property name");

				const value = this.expression();
				properties.push(new Property(name, value));

				if (this.match(TOKEN_TYPE.COMMA)) {
					continue;
				}

				break;
			}
		}

		this.consume(TOKEN_TYPE.RIGHT_BRACE, "Expect } after object");

		return new ObjectExpression(properties);
	}
}
