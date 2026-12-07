import type { ARRAY_OPERATORS, TOKEN_TYPE } from "./constants";

export type { Visitor } from "./ast";

/** Union of all valid numeric token type IDs. */
export type TokenType = (typeof TOKEN_TYPE)[keyof typeof TOKEN_TYPE];

/** Supported array pipeline operator names after `::`. */
export type ArrayOperator = (typeof ARRAY_OPERATORS)[number];

/** Callback passed to `run()` to resolve variable names from context. */
export type ContextLookup = (variableName: string) => any;
