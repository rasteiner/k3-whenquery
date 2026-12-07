import type { Token } from "./tokens";
import type { ArrayOperator } from "./types";

/**
 * Visitor contract implemented by the Interpreter (or any AST walker)
 * to evaluate each expression node type.
 */
export interface Visitor {
	visit: (node: ExpressionNode) => any;
	visitUnary: (node: Unary) => any;
	visitBinary: (node: Binary) => any;
	visitIdentifier: (node: Identifier) => any;
	visitObjectExpression: (node: ObjectExpression) => any;
	visitArrayExpression: (node: ArrayExpression) => any;
	visitProperty: (node: Property) => any;
	visitTernary: (node: Ternary) => any;
	visitNullishCoalescing: (node: NullishCoalescing) => any;
	visitLiteral: (node: Literal) => any;
	visitMemberAccess: (node: MemberAccess) => any;
	visitComputedMemberAccess: (node: ComputedMemberAccess) => any;
	visitArrayOperation: (node: ArrayOperation) => any;
	visitArrayReducer: (node: ArrayReducer) => any;
	visitCurrent: (node: Current) => any;
}

/** Base class for all parsed query expression nodes. */
export class ExpressionNode {
	accept(visitor: Visitor): any {
		return visitor.visit(this);
	}
}

// --- Literals & Identifiers ---

/** Primitive literal value (`string`, `number`, `boolean`, `null`, `RegExp`). */
export class Literal extends ExpressionNode {
	value: any;

	constructor(value: any) {
		super();
		this.value = value;
	}

	override accept(visitor: Visitor): any {
		return visitor.visitLiteral(this);
	}
}

/** Variable reference resolved against the context lookup (e.g., `user`). */
export class Identifier extends ExpressionNode {
	value: string;

	constructor(value: string) {
		super();
		this.value = value;
	}

	override accept(visitor: Visitor): any {
		return visitor.visitIdentifier(this);
	}
}

/** Current item (`$`, index 0) or accumulator (`$1`, index 1) in array ops. */
export class Current extends ExpressionNode {
	index: number;

	constructor(index: number = 0) {
		super();
		this.index = index;
	}

	override accept(visitor: Visitor): any {
		return visitor.visitCurrent(this);
	}
}

// --- Operators & Conditionals ---

/** Prefix unary operation (`!expr` or `-expr`). */
export class Unary extends ExpressionNode {
	operator: Token;
	right: ExpressionNode;

	constructor(operator: Token, right: ExpressionNode) {
		super();
		this.operator = operator;
		this.right = right;
	}

	override accept(visitor: Visitor): any {
		return visitor.visitUnary(this);
	}
}

/** Infix binary operation (`+`, `-`, `*`, `/`, `%`, `==`, `!=`, `=~`, etc.). */
export class Binary extends ExpressionNode {
	left: ExpressionNode;
	operator: Token;
	right: ExpressionNode;

	constructor(left: ExpressionNode, operator: Token, right: ExpressionNode) {
		super();
		this.left = left;
		this.operator = operator;
		this.right = right;
	}

	override accept(visitor: Visitor): any {
		return visitor.visitBinary(this);
	}
}

/** Conditional ternary expression (`condition ? ifTrue : ifFalse`). */
export class Ternary extends ExpressionNode {
	condition: ExpressionNode;
	ifTrue: ExpressionNode;
	ifFalse: ExpressionNode;

	constructor(
		condition: ExpressionNode,
		ifTrue: ExpressionNode,
		ifFalse: ExpressionNode
	) {
		super();
		this.condition = condition;
		this.ifTrue = ifTrue;
		this.ifFalse = ifFalse;
	}

	override accept(visitor: Visitor): any {
		return visitor.visitTernary(this);
	}
}

/** Fallback expression (`left ?? right`) returning `right` if `left` is falsy. */
export class NullishCoalescing extends ExpressionNode {
	left: ExpressionNode;
	right: ExpressionNode;

	constructor(left: ExpressionNode, right: ExpressionNode) {
		super();
		this.left = left;
		this.right = right;
	}

	override accept(visitor: Visitor): any {
		return visitor.visitNullishCoalescing(this);
	}
}

// --- Data Structures & Property Access ---

/** Key-value pair inside an `ObjectExpression`. */
export class Property extends ExpressionNode {
	key: string;
	value: ExpressionNode;

	constructor(key: string, value: ExpressionNode) {
		super();
		this.key = key;
		this.value = value;
	}

	override accept(visitor: Visitor): any {
		return visitor.visitProperty(this);
	}
}

/** Object literal expression (e.g., `{ key: value }`). */
export class ObjectExpression extends ExpressionNode {
	properties: Array<Property>;

	constructor(properties: Array<Property>) {
		super();
		this.properties = properties;
	}

	override accept(visitor: Visitor): any {
		return visitor.visitObjectExpression(this);
	}
}

/** Array literal expression (e.g., `[1, 2, 3]`). */
export class ArrayExpression extends ExpressionNode {
	elements: Array<ExpressionNode>;

	constructor(elements: Array<ExpressionNode>) {
		super();
		this.elements = elements;
	}

	override accept(visitor: Visitor): any {
		return visitor.visitArrayExpression(this);
	}
}

/** Dot-notation property lookup (e.g., `user.name`). */
export class MemberAccess extends ExpressionNode {
	object: ExpressionNode;
	property: string;

	constructor(object: ExpressionNode, property: string) {
		super();
		this.object = object;
		this.property = property;
	}

	override accept(visitor: Visitor): any {
		return visitor.visitMemberAccess(this);
	}
}

/** Bracket-notation property or index lookup (e.g., `items[0]`, `user[key]`). */
export class ComputedMemberAccess extends ExpressionNode {
	object: ExpressionNode;
	property: ExpressionNode;

	constructor(object: ExpressionNode, property: ExpressionNode) {
		super();
		this.object = object;
		this.property = property;
	}

	override accept(visitor: Visitor): any {
		return visitor.visitComputedMemberAccess(this);
	}
}

// --- Array Pipelines ---

/** Array pipeline operation (`::any`, `::all`, `::count`, `::filter`, `::map`). */
export class ArrayOperation extends ExpressionNode {
	left: ExpressionNode;
	operator: Exclude<ArrayOperator, "reduce">;
	right: ExpressionNode;

	constructor(
		left: ExpressionNode,
		operator: Exclude<ArrayOperator, "reduce">,
		right: ExpressionNode
	) {
		super();
		this.left = left;
		this.operator = operator;
		this.right = right;
	}

	override accept(visitor: Visitor): any {
		return visitor.visitArrayOperation(this);
	}
}

/** Array fold operation (`items::reduce(body, initialValue)`). */
export class ArrayReducer extends ExpressionNode {
	left: ExpressionNode;
	body: ExpressionNode;
	initialValue: ExpressionNode | undefined;

	constructor(
		left: ExpressionNode,
		body: ExpressionNode,
		initialValue?: ExpressionNode | undefined
	) {
		super();
		this.left = left;
		this.body = body;
		this.initialValue = initialValue;
	}

	override accept(visitor: Visitor): any {
		return visitor.visitArrayReducer(this);
	}
}
