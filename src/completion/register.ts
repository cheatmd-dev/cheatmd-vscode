import * as vscode from "vscode";
import { ModuleCache } from "./cache";
import { isInsideCheatComment } from "./context";
import { completeInsideCheatBlock, completeVariableReference, TriggerChar } from "./providers";

const TRIGGER_CHARACTERS = ["$", "<", "-", " "];

export function registerCompletion(context: vscode.ExtensionContext): void {
  const channel = vscode.window.createOutputChannel("CheatMD Completion");
  context.subscriptions.push(channel);

  const cache = new ModuleCache();
  cache.indexWorkspace(channel).catch((err) => {
    channel.appendLine(`Workspace scanning failed: ${err}`);
  });

  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument((document) => {
      if (document.languageId === "markdown") cache.indexText(document.getText());
    }),
    vscode.languages.registerCompletionItemProvider(
      "markdown",
      { provideCompletionItems: (document, position) => provide(document, position, cache) },
      ...TRIGGER_CHARACTERS,
    ),
  );
}

function provide(
  document: vscode.TextDocument,
  position: vscode.Position,
  cache: ModuleCache,
): vscode.CompletionItem[] {
  const linePrefix = document.lineAt(position.line).text.substring(0, position.character);

  if (isInsideCheatComment(document, position)) {
    return completeInsideCheatBlock(document, position, linePrefix, cache);
  }
  const triggerChar = detectTriggerChar(linePrefix);
  if (triggerChar) return completeVariableReference(document, position, triggerChar, cache);
  return [];
}

function detectTriggerChar(linePrefix: string): TriggerChar | null {
  const lastChar = linePrefix.charAt(linePrefix.length - 1);
  if (lastChar === "$") return "$";
  if (lastChar === "<") return "<";
  return null;
}
