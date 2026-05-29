import * as vscode from "vscode";

export interface SelectorOption {
  label: string;
  detail: string;
}

// CheatMD DSL keywords offered at the start of a line inside a cheat block.
export const DSL_KEYWORDS: ReadonlyArray<string> = ["var", "import", "export", "chain", "if", "fi"];

// Selector options offered after a "---" separator.
export const SELECTOR_OPTIONS: ReadonlyArray<SelectorOption> = [
  { label: "--header", detail: "Header text shown above the picker" },
  { label: "--delimiter", detail: "Split each output line by character into columns" },
  { label: "--column", detail: "Show column N (1-indexed) in the picker (display-only)" },
  { label: "--select-column", detail: "Return column N (1-indexed) as the value" },
  { label: "--map", detail: "Transform the selected value with a command" },
  { label: "--multi", detail: "Enable multi-select with Space to toggle checkboxes" },
];

export function buildItem(label: string, kind: vscode.CompletionItemKind, detail: string): vscode.CompletionItem {
  const item = new vscode.CompletionItem(label, kind);
  item.detail = detail;
  return item;
}
