import * as vscode from "vscode";

import { CheatCodeLensProvider } from "./codelens";
import { ChildTracker } from "./process/children";
import { registerCompletion } from "./completion/register";
import { registerLinter } from "./linter/register";
import { runCheat } from "./runner/runner";

const children = new ChildTracker();
let linterDispose: (() => void) | undefined;

export function activate(context: vscode.ExtensionContext): void {
  const diagnosticCollection = vscode.languages.createDiagnosticCollection("cheatmd");
  context.subscriptions.push(diagnosticCollection);

  const linter = registerLinter(context, diagnosticCollection, children);
  linterDispose = () => linter.dispose();

  registerCompletion(context);

  context.subscriptions.push(
    vscode.languages.registerCodeLensProvider("markdown", new CheatCodeLensProvider()),
    vscode.commands.registerCommand("cheatmd.runCheat", (title: string, uri: vscode.Uri) => {
      void runCheat(title, uri, children);
    }),
  );
}

export function deactivate(): void {
  linterDispose?.();
  children.terminateAll();
}
