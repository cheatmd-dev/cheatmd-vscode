import * as vscode from "vscode";
import { CHEAT_OPEN, isCheatOpen, matchImportDef, matchVarDef } from "../dsl";

export interface CheatBlockVars {
  localVars: string[];
  importedModules: string[];
}

// True when `position` sits inside an open `<!-- cheat -->` comment block.
export function isInsideCheatComment(document: vscode.TextDocument, position: vscode.Position): boolean {
  for (let i = position.line; i >= 0; i--) {
    const text = document.lineAt(i).text;
    const openIndex = text.lastIndexOf("<!--");
    const closeIndex = text.lastIndexOf("-->");

    if (openIndex !== -1 && openIndex > closeIndex) {
      // Unclosed comment opens on this line; check whether it (or an earlier
      // opener on the same line) introduces a cheat block.
      return CHEAT_OPEN.test(text.substring(openIndex)) || (i < position.line && CHEAT_OPEN.test(text));
    }
    if (closeIndex !== -1 && closeIndex > openIndex) {
      // Nearest delimiter above is a close, so we're outside comments.
      return false;
    }
  }
  return false;
}

// Collect local var declarations and imported module names from the cheat
// section enclosing the cursor (bounded by the nearest heading above and the
// next heading below).
export function getVariablesInCurrentCheat(
  document: vscode.TextDocument,
  position: vscode.Position,
): CheatBlockVars {
  const headingLine = findHeadingAbove(document, position.line);
  if (headingLine === -1) return { localVars: [], importedModules: [] };
  const endLine = findHeadingBelow(document, headingLine + 1);
  return scanBlockRange(document, headingLine, endLine);
}

function findHeadingAbove(document: vscode.TextDocument, fromLine: number): number {
  for (let i = fromLine; i >= 0; i--) {
    if (document.lineAt(i).text.startsWith("#")) return i;
  }
  return -1;
}

function findHeadingBelow(document: vscode.TextDocument, fromLine: number): number {
  for (let i = fromLine; i < document.lineCount; i++) {
    if (document.lineAt(i).text.startsWith("#")) return i - 1;
  }
  return document.lineCount - 1;
}

function scanBlockRange(document: vscode.TextDocument, start: number, end: number): CheatBlockVars {
  const localVars: string[] = [];
  const importedModules: string[] = [];
  let inCheatComment = false;

  for (let i = start; i <= end; i++) {
    const text = document.lineAt(i).text.trim();
    if (isCheatOpen(text)) inCheatComment = true;
    if (inCheatComment) collectDefs(text, localVars, importedModules);
    if (text.includes("-->")) inCheatComment = false;
  }
  return { localVars, importedModules };
}

function collectDefs(line: string, localVars: string[], importedModules: string[]): void {
  const varName = matchVarDef(line);
  if (varName) {
    localVars.push(varName);
    return;
  }
  const moduleName = matchImportDef(line);
  if (moduleName) importedModules.push(moduleName);
}
