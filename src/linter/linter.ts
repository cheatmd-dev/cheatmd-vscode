import * as vscode from "vscode";
import * as cp from "child_process";

import { LINTER_DEBOUNCE_MS } from "../constants";
import { getLinterConfig, LinterConfig } from "../config";
import { ChildTracker } from "../process/children";
import { resolveCheatDir } from "../workspace";
import { parseDiagnostics } from "./diagnostics";

export interface LinterDeps {
  diagnosticCollection: vscode.DiagnosticCollection;
  channel: vscode.OutputChannel;
  children: ChildTracker;
}

// Debounced linter: re-runs cheatmd --lint on the resolved workspace dir and
// pushes the parsed findings into the supplied DiagnosticCollection.
export class Linter {
  private timeout: NodeJS.Timeout | undefined;

  constructor(private deps: LinterDeps) {}

  trigger(document?: vscode.TextDocument): void {
    if (this.timeout) clearTimeout(this.timeout);
    this.timeout = setTimeout(() => this.run(document), LINTER_DEBOUNCE_MS);
  }

  dispose(): void {
    if (this.timeout) clearTimeout(this.timeout);
    this.timeout = undefined;
  }

  private run(document?: vscode.TextDocument): void {
    const config = getLinterConfig();
    if (!config.enabled) {
      this.deps.diagnosticCollection.clear();
      return;
    }
    const lintDir = resolveCheatDir(document?.uri);
    if (!lintDir) return;
    this.spawn(config, lintDir);
  }

  private spawn(config: LinterConfig, lintDir: string): void {
    this.deps.channel.appendLine(`Running lint in directory: ${lintDir}`);
    const args = buildLintArgs(config, lintDir);
    const child = cp.spawn(config.executablePath, args, { cwd: lintDir });
    this.deps.children.track(child);

    let stdout = "";
    let stderr = "";
    child.stdout?.on("data", (data) => { stdout += data.toString(); });
    child.stderr?.on("data", (data) => { stderr += data.toString(); });
    child.on("error", (err: NodeJS.ErrnoException) => {
      if (err.code === "ENOENT") this.reportMissingBinary(config.executablePath);
      else this.deps.channel.appendLine(`Error: ${err.message}`);
    });
    child.on("close", () => this.handleResult(stdout, stderr, lintDir));
  }

  private handleResult(stdout: string, stderr: string, lintDir: string): void {
    const output = `${stdout}\n${stderr}`;
    this.deps.channel.appendLine(`Lint completed. Output length: ${output.length}`);
    this.publish(parseDiagnostics(output, lintDir));
  }

  private reportMissingBinary(executablePath: string): void {
    this.deps.channel.appendLine(
      `Error: cheatmd executable not found at '${executablePath}'. Please check your 'cheatmd.linter.executablePath' setting.`,
    );
    vscode.window.showWarningMessage(
      `CheatMD: Linter executable '${executablePath}' not found. Please configure the correct path in settings.`,
    );
  }

  private publish(byFile: Map<string, vscode.Diagnostic[]>): void {
    this.deps.diagnosticCollection.clear();
    for (const [uriStr, diags] of byFile.entries()) {
      this.deps.diagnosticCollection.set(vscode.Uri.parse(uriStr), diags);
    }
  }
}

function buildLintArgs(config: LinterConfig, lintDir: string): string[] {
  const args = ["--lint"];
  if (config.strict) args.push("--strict");
  args.push(lintDir);
  return args;
}
