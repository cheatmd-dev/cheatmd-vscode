import * as vscode from "vscode";
import { ChildTracker } from "../process/children";
import { Linter } from "./linter";

// Wire up the linter to the document lifecycle events. Returns the Linter so
// caller can dispose() it during extension deactivation.
export function registerLinter(
  context: vscode.ExtensionContext,
  diagnosticCollection: vscode.DiagnosticCollection,
  children: ChildTracker,
): Linter {
  const channel = vscode.window.createOutputChannel("CheatMD");
  context.subscriptions.push(channel);

  const linter = new Linter({ diagnosticCollection, channel, children });
  triggerForActiveEditor(linter);
  subscribeToDocumentEvents(context, linter);
  return linter;
}

function triggerForActiveEditor(linter: Linter): void {
  const editor = vscode.window.activeTextEditor;
  if (editor?.document.languageId === "markdown") {
    linter.trigger(editor.document);
  }
}

function subscribeToDocumentEvents(context: vscode.ExtensionContext, linter: Linter): void {
  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor((editor) => {
      if (editor?.document.languageId === "markdown") linter.trigger(editor.document);
    }),
    vscode.workspace.onDidSaveTextDocument((document) => {
      if (document.languageId === "markdown") linter.trigger(document);
    }),
    vscode.workspace.onDidOpenTextDocument((document) => {
      if (document.languageId === "markdown") linter.trigger(document);
    }),
  );
}
