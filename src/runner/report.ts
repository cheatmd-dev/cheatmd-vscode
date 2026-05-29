import * as vscode from "vscode";

// Payload sent on the headless protocol's `completed` notification. Per the
// spec, status is exactly one of:
//   "success" — command ran and finished without error.
//   "error"   — anything went wrong; `error` holds the human-readable reason
//               and `exit_code` may be -1 when no process actually ran.
export interface CompletedParams {
  status: "success" | "error";
  command: string;
  stdout: string;
  stderr: string;
  error?: string;
  exit_code: number;
}

// Render a completed run into the output channel and surface a status toast.
export function reportCompleted(channel: vscode.OutputChannel, params: CompletedParams): void {
  channel.appendLine(`[Info] Completed: ${params.command} (Exit Code: ${params.exit_code})`);
  appendStream(channel, "Standard Output", params.stdout);
  appendStream(channel, "Standard Error", params.stderr);

  if (params.status === "success") {
    vscode.window.showInformationMessage("CheatMD: Execution completed successfully!");
    return;
  }
  const reason = params.error || params.stderr || `exit code ${params.exit_code}`;
  vscode.window.showErrorMessage(`CheatMD Execution Failed: ${reason}`);
}

function appendStream(channel: vscode.OutputChannel, label: string, content: string): void {
  if (!content || content.trim() === "") return;
  channel.appendLine(`\n--- ${label} ---`);
  channel.append(content);
  channel.appendLine(`\n${"-".repeat(label.length + 8)}\n`);
}
