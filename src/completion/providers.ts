import * as vscode from "vscode";
import { buildItem, DSL_KEYWORDS, SELECTOR_OPTIONS } from "./keywords";
import { ModuleCache } from "./cache";
import { getVariablesInCurrentCheat } from "./context";

const LINE_START_KEYWORD = /^\s*[a-zA-Z]*$/;
const IMPORT_PREFIX = /\bimport\s+[a-zA-Z0-9_-]*$/;
const SELECTOR_PREFIX = /---.*--[a-zA-Z-]*$/;
const IF_VAR_PREFIX = /\bif\s+\$?[a-zA-Z0-9_]*$/;

export type TriggerChar = "$" | "<";

// Completions offered while the cursor is inside a `<!-- cheat -->` DSL block.
export function completeInsideCheatBlock(
  document: vscode.TextDocument,
  position: vscode.Position,
  linePrefix: string,
  cache: ModuleCache,
): vscode.CompletionItem[] {
  if (LINE_START_KEYWORD.test(linePrefix)) return keywordCompletions();
  if (IMPORT_PREFIX.test(linePrefix)) return moduleCompletions(cache);
  if (SELECTOR_PREFIX.test(linePrefix)) return selectorCompletions();
  if (IF_VAR_PREFIX.test(linePrefix)) return localVarCompletions(document, position);
  return [];
}

// Completions offered when referencing a variable via `$` or `<` outside the
// DSL block (in prose or shell fences).
export function completeVariableReference(
  document: vscode.TextDocument,
  position: vscode.Position,
  triggerChar: TriggerChar,
  cache: ModuleCache,
): vscode.CompletionItem[] {
  const { localVars, importedModules } = getVariablesInCurrentCheat(document, position);
  const allVars = unionVars(localVars, importedModules, cache);
  return allVars.map((name) => buildVariableItem(name, triggerChar));
}

function keywordCompletions(): vscode.CompletionItem[] {
  return DSL_KEYWORDS.map((k) => buildItem(k, vscode.CompletionItemKind.Keyword, "CheatMD DSL keyword"));
}

function moduleCompletions(cache: ModuleCache): vscode.CompletionItem[] {
  return cache.names().map((name) =>
    buildItem(name, vscode.CompletionItemKind.Module, "CheatMD Exported Module"),
  );
}

function selectorCompletions(): vscode.CompletionItem[] {
  return SELECTOR_OPTIONS.map((opt) =>
    buildItem(opt.label, vscode.CompletionItemKind.Property, opt.detail),
  );
}

function localVarCompletions(document: vscode.TextDocument, position: vscode.Position): vscode.CompletionItem[] {
  const { localVars } = getVariablesInCurrentCheat(document, position);
  return localVars.map((v) => buildItem(v, vscode.CompletionItemKind.Variable, "Local variable"));
}

function unionVars(localVars: string[], importedModules: string[], cache: ModuleCache): string[] {
  const set = new Set<string>(localVars);
  for (const mod of importedModules) {
    cache.get(mod)?.variables.forEach((v) => set.add(v));
  }
  return Array.from(set);
}

function buildVariableItem(name: string, triggerChar: TriggerChar): vscode.CompletionItem {
  const item = buildItem(name, vscode.CompletionItemKind.Variable, "CheatMD Variable");
  // For angle-bracket references, also close the bracket.
  if (triggerChar === "<") item.insertText = `${name}>`;
  return item;
}
