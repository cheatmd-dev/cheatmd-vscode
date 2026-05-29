import * as vscode from "vscode";
import { collectRunTargets } from "./run-targets";

// Decorates fenced code blocks with a "▶ Run with CheatMD" CodeLens above the
// opening fence. The lens fires the `cheatmd.runCheat` command with a query
// built from a CheatMD section heading and the optional fence `title:` attribute.
export class CheatCodeLensProvider implements vscode.CodeLensProvider {
  public provideCodeLenses(document: vscode.TextDocument, _token: vscode.CancellationToken): vscode.CodeLens[] {
    const lines = Array.from({ length: document.lineCount }, (_, i) => document.lineAt(i).text);
    return collectRunTargets(lines).map((target) => buildLens(document, target));
  }
}

function buildLens(document: vscode.TextDocument, target: { line: number; lineText: string; queryTitle: string }): vscode.CodeLens {
  const range = new vscode.Range(target.line, 0, target.line, target.lineText.length);
  return new vscode.CodeLens(range, {
    title: "▶ Run with CheatMD",
    command: "cheatmd.runCheat",
    arguments: [target.queryTitle, document.uri],
  });
}
