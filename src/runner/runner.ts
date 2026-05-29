import * as vscode from "vscode";
import * as cp from "child_process";
import * as readline from "readline";

import { getLinterConfig } from "../config";
import { ChildTracker } from "../process/children";
import { resolveCheatDir } from "../workspace";
import { getOutputChannel } from "../output-channel";
import { collectUserValues, PromptVariable } from "./var-prompt";
import { CompletedParams, reportCompleted } from "./report";

interface RpcMessage {
  method?: string;
  params?: unknown;
  id?: unknown;
}

// Start cheatmd in headless mode and drive its JSON-RPC variable prompts.
export async function runCheat(title: string, uri: vscode.Uri, children: ChildTracker): Promise<void> {
  const execDir = resolveCheatDir(uri);
  if (!execDir) return;

  const channel = getOutputChannel();
  announceStart(channel, title);

  const child = spawnCheatmd(title, execDir, channel);
  if (!child) return;
  children.track(child);
  wireChild(child, channel);
}

function announceStart(channel: vscode.OutputChannel, title: string): void {
  channel.clear();
  channel.appendLine(`[Info] Executing: ${title}`);
  channel.show();
}

function spawnCheatmd(title: string, execDir: string, channel: vscode.OutputChannel): cp.ChildProcessWithoutNullStreams | null {
  const { executablePath } = getLinterConfig();
  try {
    return cp.spawn(executablePath, ["--headless", "-e", "-q", title, execDir], { cwd: execDir });
  } catch (err: unknown) {
    const message = errorMessage(err);
    channel.appendLine(`[Error] Execution error: ${message}`);
    vscode.window.showErrorMessage(`CheatMD execution error: ${message}`);
    return null;
  }
}

function wireChild(child: cp.ChildProcessWithoutNullStreams, channel: vscode.OutputChannel): void {
  child.on("error", (err) => {
    channel.appendLine(`[Error] Failed to start cheatmd: ${err.message}`);
    vscode.window.showErrorMessage(`CheatMD failed to start: ${err.message}`);
  });
  child.stderr.on("data", (data) => channel.append(`[Stderr] ${data}`));

  readline
    .createInterface({ input: child.stdout, terminal: false })
    .on("line", (line) => handleLine(line, child, channel));
}

function handleLine(line: string, child: cp.ChildProcessWithoutNullStreams, channel: vscode.OutputChannel): void {
  const req = parseRpc(line);
  if (!req) return;
  if (isPromptRpcMessage(req)) {
    void handlePrompt(req, child, channel);
  } else if (isCompletedRpcMessage(req)) {
    reportCompleted(channel, req.params);
  }
}

async function handlePrompt(
  req: RpcMessage & { params: { variables: PromptVariable[] } },
  child: cp.ChildProcessWithoutNullStreams,
  channel: vscode.OutputChannel,
): Promise<void> {
  const values = await collectUserValues(req.params.variables);
  if (values === null) {
    // Per the headless spec, code -32000 signals user abort. Sending the
    // frame lets cheatmd exit cleanly instead of dying on a broken stdin
    // write; ChildTracker still reaps if the runner declines to exit.
    channel.appendLine("[Info] Execution cancelled by user.");
    child.stdin.write(rpcErrorAborted(req.id) + "\n");
    return;
  }
  child.stdin.write(rpcResponse(req.id, values) + "\n");
}

function parseRpc(line: string): RpcMessage | null {
  try {
    return JSON.parse(line) as RpcMessage;
  } catch {
    return null;
  }
}

function rpcResponse(id: unknown, values: Record<string, string>): string {
  return JSON.stringify({ jsonrpc: "2.0", result: { values }, id });
}

// JSON-RPC error frame the headless spec uses to signal user abort. Code
// -32000 is the protocol's "server error" range, reserved for application
// signals like this one.
function rpcErrorAborted(id: unknown): string {
  return JSON.stringify({
    jsonrpc: "2.0",
    error: { code: -32000, message: "User aborted" },
    id,
  });
}

function isPromptRpcMessage(msg: RpcMessage): msg is RpcMessage & { params: { variables: PromptVariable[] } } {
  if (msg.method !== "prompt" || !msg.params || typeof msg.params !== "object") {
    return false;
  }
  const params = msg.params as Record<string, unknown>;
  return Array.isArray(params.variables) && params.variables.every(isPromptVariable);
}

function isCompletedRpcMessage(msg: RpcMessage): msg is RpcMessage & { params: CompletedParams } {
  if (msg.method !== "completed" || !msg.params || typeof msg.params !== "object") {
    return false;
  }
  const params = msg.params as Record<string, unknown>;
  return (params.status === "success" || params.status === "error") &&
    typeof params.command === "string" &&
    typeof params.stdout === "string" &&
    typeof params.stderr === "string" &&
    typeof params.exit_code === "number";
}

function isPromptVariable(value: unknown): value is PromptVariable {
  if (!value || typeof value !== "object") {
    return false;
  }
  const variable = value as Record<string, unknown>;
  // `options` is optional. Accept missing/null (runner may emit either) or a
  // homogeneous string array; reject anything else.
  const hasValidOptions =
    variable.options == null ||
    (Array.isArray(variable.options) && variable.options.every((opt) => typeof opt === "string"));

  return typeof variable.name === "string" &&
    typeof variable.header === "string" &&
    typeof variable.placeholder === "string" &&
    hasValidOptions;
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
