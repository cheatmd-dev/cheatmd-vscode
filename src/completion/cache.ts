import * as vscode from "vscode";
import { matchExportDef, matchVarDef } from "../dsl";

export interface ExportedModule {
  name: string;
  variables: string[];
}

// In-memory index of exported cheat modules, keyed by module name.
export class ModuleCache {
  private byName: Map<string, ExportedModule> = new Map();

  get(name: string): ExportedModule | undefined {
    return this.byName.get(name);
  }

  names(): string[] {
    return Array.from(this.byName.keys());
  }

  size(): number {
    return this.byName.size;
  }

  // Index every exported module declared in `text` (a single document). Cheat
  // blocks are bounded by `<!-- cheat ... -->` HTML comments.
  indexText(text: string): void {
    for (const block of iterateCheatBlocks(text)) {
      const mod = parseExportedModule(block);
      if (mod) this.byName.set(mod.name, mod);
    }
  }

  async indexWorkspace(channel: vscode.OutputChannel): Promise<void> {
    this.byName.clear();
    const files = await vscode.workspace.findFiles("**/*.md");
    channel.appendLine(`Scanning workspace for cheatmd modules. Found ${files.length} markdown files.`);
    for (const file of files) {
      await this.indexFile(file, channel);
    }
    channel.appendLine(`Scan complete. Loaded ${this.size()} modules: ${this.names().join(", ")}`);
  }

  private async indexFile(uri: vscode.Uri, channel: vscode.OutputChannel): Promise<void> {
    try {
      const data = await vscode.workspace.fs.readFile(uri);
      this.indexText(Buffer.from(data).toString("utf8"));
    } catch (err) {
      channel.appendLine(`Failed to read file ${uri.fsPath}: ${err}`);
    }
  }
}

function* iterateCheatBlocks(text: string): Generator<string> {
  const re = /<!--([\s\S]*?)-->/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    const content = match[1].trim();
    if (content.startsWith("cheat")) yield content;
  }
}

function parseExportedModule(block: string): ExportedModule | null {
  let moduleName: string | undefined;
  const variables: string[] = [];
  for (const line of block.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const exportName = matchExportDef(trimmed);
    if (exportName) {
      moduleName = exportName;
      continue;
    }
    const varName = matchVarDef(trimmed);
    if (varName) variables.push(varName);
  }
  return moduleName ? { name: moduleName, variables } : null;
}
