import type {
	ArrayExpression,
	ArrayOperation,
	ArrayReducer,
	Binary,
	ComputedMemberAccess,
	Current,
	ExpressionNode,
	Identifier,
	Literal,
	MemberAccess,
	NullishCoalescing,
	ObjectExpression,
	Property,
	Ternary,
	Unary,
	Visitor
} from "./ast";
import type { ContextLookup } from "./types";
import { TOKEN_TYPE } from "./constants";

/**
 * Expression scanner, parser, and interpreter for `whenQuery` aka Kirby
 * eXpression Language (KXL) =}.  
 * Evaluates parsed `ExpressionNode` trees against a context lookup function.
 *
 * Original code copyright (c) Roman Steiner:
 * https://github.com/rasteiner/k3-whenquery/blob/main/src/lib/interpreter.ts
 *
 * Adapted solely to satisfy strict TypeScript compiler options;
 * runtime logic remains unchanged.
 */
export class Interpreter implements Visitor {
	private currentStack: any[];
	private previousStack: any[];
	private lookup: ContextLookup;

	constructor(lookup: ContextLookup) {
		this.lookup = lookup;
		this.currentStack = [];
		this.previousStack = [];
	}

	/** Dispatches evaluation to the given AST node via double dispatch. */
	visit(node: ExpressionNode): any {
		return node.accept(this);
	}

	/**
	 * Resolves `$` (`index === 0`) from `currentStack` or `$1` (`index === 1`)
	 * from `previousStack` inside array callbacks.
	 */
	visitCurrent(current: Current): any {
		if (current.index === 0) {
			return this.currentStack[this.currentStack.length - 1];
		} else {
			return this.previousStack[this.previousStack.length - 1];
		}
	}

	/**
	 * Executes array pipeline methods (`::any`, `::all`, `::filter`, `::map`,
	 * `::count`), pushing each element onto `currentStack` for `$`.
	 */
	visitArrayOperation(node: ArrayOperation): any {
		const array = this.visit(node.left);
		if (Array.isArray(array)) {
			const jsname: Record<string, string> = {
				any: "some",
				all: "every"
			};

			switch (node.operator) {
				case "any":
				case "filter":
				case "map":
				case "all":
					return (array as any)[jsname[node.operator] ?? node.operator](
						(item: any) => {
							this.currentStack.push(item);
							const result = this.visit(node.right);
							this.currentStack.pop();
							return result;
						}
					);
				case "count":
					//shortcut for literal true
					if ((node.right as Literal).value === true) {
						return array.length;
					}

					return array.reduce((count: number, item: any) => {
						this.currentStack.push(item);
						const result = this.visit(node.right);
						this.currentStack.pop();
						return result ? count + 1 : count;
					}, 0);
			}
		} else {
			console.warn("Array operation on non-array", node, "returning null");
			return null;
		}
	}

	/**
	 * Executes `::reduce(body, initialValue)`, pushing each element onto
	 * `currentStack` (`$`) and the accumulator onto `previousStack` (`$1`).
	 */
	visitArrayReducer(node: ArrayReducer): any {
		const array = this.visit(node.left);
		if (Array.isArray(array)) {
			let value: any;
			let startIndex = 0;

			if (node.initialValue !== undefined) {
				//reduce with initial value
				value = this.visit(node.initialValue);
			} else {
				// reduce without initial value: initial value is first element
				value = array[0];
				startIndex = 1;
			}

			for (let i = startIndex; i < array.length; i++) {
				this.currentStack.push(array[i]);
				this.previousStack.push(value);
				value = this.visit(node.body);
				this.previousStack.pop();
				this.currentStack.pop();
			}

			return value;
		} else {
			console.warn("Array reducer on non-array", node, "returning null");
			return null;
		}
	}

	/**
	 * Evaluates binary operations (`+`, `-`, `*`, `/`, `%`, comparisons,
	 * logical `&&` / `||`, and `=~` search/regex/modulo/array matching).
	 */
	visitBinary(node: Binary): any {
		const left: any = this.visit(node.left);
		const right: any = this.visit(node.right);

		switch (node.operator.type) {
			/* eslint-disable eqeqeq */
			case TOKEN_TYPE.PLUS:
				return left + right;
			case TOKEN_TYPE.MINUS:
				return left - right;
			case TOKEN_TYPE.STAR:
				return left * right;
			case TOKEN_TYPE.SLASH:
				return left / right;
			case TOKEN_TYPE.GREATER:
				return left > right;
			case TOKEN_TYPE.GREATER_EQUAL:
				return left >= right;
			case TOKEN_TYPE.LESS:
				return left < right;
			case TOKEN_TYPE.LESS_EQUAL:
				return left <= right;
			case TOKEN_TYPE.BANG_EQUAL:
				return left != right;
			case TOKEN_TYPE.EQUAL:
				return left == right;
			/* eslint-enable eqeqeq */
			case TOKEN_TYPE.AND:
				return left && right;
			case TOKEN_TYPE.OR:
				return left || right;
			case TOKEN_TYPE.MOD:
				return left % right;
			case TOKEN_TYPE.SEARCH:
				return this.search(left, right);
			default:
				throw new Error(`Unknown operator: ${node.operator.lexeme}`);
		}
	}

	search(left: any, right: any): boolean {
		if (typeof left === "string" && typeof right === "string") {
			return left.includes(right);
		}

		if (typeof left === "number" && typeof right === "number") {
			return left % right === 0;
		}

		if (typeof left === "string" && right instanceof RegExp) {
			return right.test(left);
		}

		if (Array.isArray(left)) {
			if (Array.isArray(right)) {
				return right.every((x: any) => left.includes(x));
			} else {
				return left.includes(right);
			}
		} else if (Array.isArray(right)) {
			return right.includes(left);
		}

		return false;
	}

	/** Evaluates an `ArrayExpression` into a JavaScript array. */
	visitArrayExpression(node: ArrayExpression): any {
		return node.elements.map((e) => this.visit(e));
	}

	/** Returns the raw value stored in a `Literal` node. */
	visitLiteral(node: Literal): any {
		return node.value;
	}

	/** Resolves a variable name through the context `lookup` callback. */
	visitIdentifier(node: Identifier): any {
		return this.lookup(node.value);
	}

	/**
	 * Evaluates `left ?? right`, returning `left` if truthy or `right`
	 * otherwise (falsy-coalescing semantics in KXL).
	 */
	visitNullishCoalescing(node: NullishCoalescing): any {
		const left = this.visit(node.left);
		if (left) return left;
		return this.visit(node.right);
	}

	/** Evaluates an `ObjectExpression` into a plain JavaScript object. */
	visitObjectExpression(node: ObjectExpression): any {
		const obj: Record<string, any> = {};
		node.properties.forEach((p) => {
			obj[p.key] = this.visit(p.value);
		});
		return obj;
	}

	/** Evaluates a single key-value `Property` node into `[key, value]`. */
	visitProperty(node: Property): any {
		return this.visit(node.value);
	}

	/** Evaluates prefix unary operations (`!right` and `-right`). */
	visitUnary(node: Unary): any {
		const right: any = this.visit(node.right);

		switch (node.operator.type) {
			case TOKEN_TYPE.MINUS:
				return -right;
			case TOKEN_TYPE.BANG:
				return !right;
			default:
				throw new Error(`Unknown operator: ${node.operator.lexeme}`);
		}
	}

	/** Evaluates `condition ? ifTrue : ifFalse`. */
	visitTernary(node: Ternary): any {
		const condition = this.visit(node.condition);
		if (condition) {
			return this.visit(node.ifTrue);
		}
		return this.visit(node.ifFalse);
	}

	/** Evaluates bracket-notation property or index access (`object[index]`). */
	visitComputedMemberAccess(node: ComputedMemberAccess): any {
		const object: any = this.visit(node.object);
		const key: any = this.visit(node.property);
		if (object !== undefined) {
			return object[key];
		}
		return undefined;
	}

	/** Evaluates dot-notation property access (`object.property`). */
	visitMemberAccess(node: MemberAccess): any {
		const object: any = this.visit(node.object);
		const key = node.property;
		if (object !== undefined) {
			return object[key];
		}
		return undefined;
	}
}
