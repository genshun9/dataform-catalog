// `dataform compile --json` の出力のうち、このツールが読む部分だけを型にしたもの。
// 出力全体の定義は @dataform/core の protos（CompiledGraph）が正。

export interface Target {
  database?: string;
  schema?: string;
  name?: string;
}

export interface CompiledAction {
  target?: Target;
  canonicalTarget?: Target;
  type?: string;
  enumType?: string;
  query?: string;
  queries?: string[];
  incrementalQuery?: string;
  preOps?: string[];
  postOps?: string[];
  disabled?: boolean;
  fileName?: string;
  tags?: string[];
  dependencyTargets?: Target[];
  parentAction?: Target;
  actionDescriptor?: {
    description?: string;
    columns?: { path?: string[]; description?: string }[];
  };
  bigquery?: { partitionBy?: string; clusterBy?: string[] };
}

export interface CompiledGraph {
  tables?: CompiledAction[];
  operations?: CompiledAction[];
  assertions?: CompiledAction[];
  declarations?: CompiledAction[];
  notebooks?: CompiledAction[];
  projectConfig?: { defaultDatabase?: string; defaultSchema?: string };
  dataformCoreVersion?: string;
  graphErrors?: { compilationErrors?: { fileName?: string; message?: string }[] };
}

/** グラフに含まれる全アクション。種別ごとの配列を1本にまとめる */
export function allActions(compiled: CompiledGraph): CompiledAction[] {
  return [
    ...(compiled.declarations ?? []),
    ...(compiled.tables ?? []),
    ...(compiled.operations ?? []),
    ...(compiled.notebooks ?? []),
    ...(compiled.assertions ?? []),
  ];
}
