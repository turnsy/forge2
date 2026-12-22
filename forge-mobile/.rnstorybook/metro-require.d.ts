/** Metro's `require.context`, which the generated story index uses. */
interface NodeRequire {
  context(path: string, recursive?: boolean, filter?: RegExp): { keys(): string[]; (id: string): unknown };
}
