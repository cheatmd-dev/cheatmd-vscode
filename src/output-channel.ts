import * as vscode from "vscode";

let channel: vscode.OutputChannel | undefined;

// Lazy singleton so we don't create the channel until the first runCheat
// invocation; activation stays cheap.
export function getOutputChannel(): vscode.OutputChannel {
  if (!channel) {
    channel = vscode.window.createOutputChannel("CheatMD Output");
  }
  return channel;
}
