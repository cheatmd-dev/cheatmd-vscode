import * as vscode from "vscode";
import * as path from "path";

// Resolve the directory cheatmd should run in: the workspace folder containing
// the given document, else the document's own directory, else the first
// workspace folder. Undefined when there is nothing to operate on.
export function resolveCheatDir(uri?: vscode.Uri): string | undefined {
  if (uri) {
    const folder = vscode.workspace.getWorkspaceFolder(uri);
    return folder ? folder.uri.fsPath : path.dirname(uri.fsPath);
  }
  const folders = vscode.workspace.workspaceFolders;
  return folders && folders.length > 0 ? folders[0].uri.fsPath : undefined;
}
