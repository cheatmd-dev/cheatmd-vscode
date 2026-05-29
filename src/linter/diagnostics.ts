import * as vscode from "vscode";
import * as path from "path";
import { DIAGNOSTIC_REGEX } from "../constants";

interface ParsedDiagnostic {
  filePathRaw: string;
  line: number;
  col: number;
  severity: string;
  message: string;
}

// Parse a linter's combined stdout+stderr into per-file diagnostics ready for
// vscode.DiagnosticCollection.set().
export function parseDiagnostics(
  output: string,
  baseDir: string,
): Map<string, vscode.Diagnostic[]> {
  const byFile = new Map<string, vscode.Diagnostic[]>();
  for (const line of output.split(/\r?\n/)) {
    const parsed = parseLine(line);
    if (!parsed) continue;
    appendDiagnostic(byFile, parsed, baseDir);
  }
  return byFile;
}

function parseLine(line: string): ParsedDiagnostic | null {
  const match = DIAGNOSTIC_REGEX.exec(line);
  if (!match) return null;
  return {
    filePathRaw: match[1],
    line: parseInt(match[2], 10),
    col: parseInt(match[3], 10),
    severity: match[4],
    message: match[5],
  };
}

function appendDiagnostic(
  byFile: Map<string, vscode.Diagnostic[]>,
  parsed: ParsedDiagnostic,
  baseDir: string,
): void {
  const uri = vscode.Uri.file(resolveAbsolute(parsed.filePathRaw, baseDir));
  const diagnostic = buildDiagnostic(parsed, uri);
  const key = uri.toString();
  const existing = byFile.get(key);
  if (existing) existing.push(diagnostic);
  else byFile.set(key, [diagnostic]);
}

function resolveAbsolute(filePath: string, baseDir: string): string {
  return path.isAbsolute(filePath) ? filePath : path.resolve(baseDir, filePath);
}

function buildDiagnostic(parsed: ParsedDiagnostic, uri: vscode.Uri): vscode.Diagnostic {
  const range = computeRange(uri, parsed.line - 1, parsed.col - 1);
  const severity = parsed.severity === "error"
    ? vscode.DiagnosticSeverity.Error
    : vscode.DiagnosticSeverity.Warning;
  const diagnostic = new vscode.Diagnostic(range, parsed.message, severity);
  diagnostic.source = "cheatmd";
  return diagnostic;
}

// Use the open document's word range when available so diagnostics highlight
// a meaningful token instead of a single character. Falls back to a single-
// column range when the document isn't open.
function computeRange(uri: vscode.Uri, line: number, col: number): vscode.Range {
  const start = new vscode.Position(line, col);
  const openDoc = findOpenDocument(uri);
  if (!openDoc) return new vscode.Range(start, new vscode.Position(line, col + 1));

  const wordRange = openDoc.getWordRangeAtPosition(start);
  if (wordRange) return new vscode.Range(start, wordRange.end);

  // No word match: highlight the entire line (typical for heading/symbol findings).
  const lineLength = openDoc.lineAt(line).text.length;
  return new vscode.Range(start, new vscode.Position(line, lineLength));
}

function findOpenDocument(uri: vscode.Uri): vscode.TextDocument | undefined {
  return vscode.workspace.textDocuments.find((d) => d.uri.toString() === uri.toString());
}
