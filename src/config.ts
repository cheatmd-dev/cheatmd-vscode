import * as vscode from "vscode";

export interface LinterConfig {
  enabled: boolean;
  strict: boolean;
  executablePath: string;
}

// Read user configuration once per call; the workspace config object is live,
// so callers always see fresh values without manual change tracking.
export function getLinterConfig(): LinterConfig {
  const config = vscode.workspace.getConfiguration("cheatmd.linter");
  return {
    enabled: config.get<boolean>("enable", true),
    strict: config.get<boolean>("strict", false),
    executablePath: config.get<string>("executablePath", "cheatmd"),
  };
}
