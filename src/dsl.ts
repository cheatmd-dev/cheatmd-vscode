// Shared CheatMD DSL grammar fragments used by the completion provider.
// Keeping these in one place avoids the same regexes drifting apart across files.

/** Opening of a CheatMD comment block: `<!-- cheat ...`. */
export const CHEAT_OPEN = /<!--\s*cheat\b/;

const VAR_DEF = /^\s*var\s+([a-zA-Z_][a-zA-Z0-9_]*)/;
const IMPORT_DEF = /^\s*import\s+([a-zA-Z0-9_-]+)/;
const EXPORT_DEF = /^\s*export\s+([a-zA-Z0-9_-]+)/;

/** Returns the variable name from a `var <name> ...` line, or undefined. */
export const matchVarDef = (line: string): string | undefined => VAR_DEF.exec(line)?.[1];

/** Returns the module name from an `import <module>` line, or undefined. */
export const matchImportDef = (line: string): string | undefined => IMPORT_DEF.exec(line)?.[1];

/** Returns the module name from an `export <module>` line, or undefined. */
export const matchExportDef = (line: string): string | undefined => EXPORT_DEF.exec(line)?.[1];

/** True when the line opens a `<!-- cheat` block. */
export const isCheatOpen = (line: string): boolean => CHEAT_OPEN.test(line);
