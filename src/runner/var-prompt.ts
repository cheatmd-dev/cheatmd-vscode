import * as vscode from "vscode";
import { showQuickPickWithCustom } from "./quick-pick";

export interface PromptVariable {
  name: string;
  header: string;
  placeholder: string;
  // Preset values for a picker. Absent or empty means free-text input.
  options?: string[];
}

// Prompt the user for each variable in order. Returns null when the user
// cancels after an input box is dismissed, so callers can treat cancellation as a
// single signal rather than threading optionals through.
export async function collectUserValues(
  variables: PromptVariable[],
): Promise<Record<string, string> | null> {
  const values: Record<string, string> = {};
  for (const v of variables) {
    const value = await promptOne(v);
    if (value === undefined) return null;
    values[v.name] = value;
  }
  return values;
}

function promptOne(v: PromptVariable): Thenable<string | undefined> {
  if (hasOptions(v)) {
    return showQuickPickWithCustom(
      v.options!,
      `Variable: ${v.name}`,
      v.header || `Select value for ${v.name}`,
    );
  }
  return vscode.window.showInputBox({
    prompt: v.header || `Enter value for ${v.name}`,
    value: v.placeholder,
  });
}

function hasOptions(v: PromptVariable): boolean {
  return Array.isArray(v.options) && v.options.length > 0;
}
