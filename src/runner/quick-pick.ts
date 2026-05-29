import * as vscode from "vscode";

// A QuickPick that also accepts whatever the user typed as a custom value.
// Returns undefined when the picker is dismissed without a selection.
export function showQuickPickWithCustom(
  options: string[],
  title: string,
  placeholder?: string,
): Promise<string | undefined> {
  return new Promise((resolve) => {
    const picker = vscode.window.createQuickPick();
    picker.title = title;
    picker.placeholder = placeholder || "Select an option or type a custom value";
    picker.items = toItems(options);

    let resolved = false;
    const finish = (value: string | undefined) => {
      if (resolved) return;
      resolved = true;
      resolve(value);
      picker.hide();
    };

    picker.onDidChangeValue((value) => {
      picker.items = value
        ? [{ label: value, description: "Type custom value..." }, ...toItems(options)]
        : toItems(options);
    });
    picker.onDidAccept(() => finish(picker.activeItems[0]?.label));
    picker.onDidHide(() => {
      finish(undefined);
      picker.dispose();
    });

    picker.show();
  });
}

function toItems(options: string[]): vscode.QuickPickItem[] {
  return options.map((label) => ({ label }));
}
