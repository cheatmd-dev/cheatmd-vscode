import { FENCE_TITLE_DOUBLE, FENCE_TITLE_SINGLE } from "./constants";
import { isCheatOpen } from "./dsl";

export interface RunTarget {
  line: number;
  lineText: string;
  queryTitle: string;
}

export function collectRunTargets(lines: string[]): RunTarget[] {
  const targets: RunTarget[] = [];
  let lastHeading: string | undefined;
  let inCodeBlock = false;

  for (let i = 0; i < lines.length; i++) {
    const lineText = lines[i] || "";
    const line = lineText.trim();

    const heading = extractHeading(line);
    if (heading !== null) {
      lastHeading = heading;
      inCodeBlock = false;
      continue;
    }

    if (!line.startsWith("```")) continue;
    if (inCodeBlock) {
      inCodeBlock = false;
      continue;
    }
    inCodeBlock = true;
    if (!lastHeading || !hasCheatBlockAfterFence(lines, i)) continue;

    const fenceTitle = parseFenceTitle(line);
    targets.push({
      line: i,
      lineText,
      queryTitle: fenceTitle ? `${lastHeading} ${fenceTitle}` : lastHeading,
    });
  }

  return targets;
}

function hasCheatBlockAfterFence(lines: string[], fenceLine: number): boolean {
  const fenceEnd = findFenceEnd(lines, fenceLine);
  if (fenceEnd === -1) return false;

  let inCheatBlock = false;
  for (let i = fenceEnd + 1; i < lines.length; i++) {
    const line = (lines[i] || "").trim();
    if (line.startsWith("#") || line.startsWith("```")) return false;
    if (isCheatOpen(line)) inCheatBlock = true;
    if (inCheatBlock && line.includes("-->")) return true;
  }
  return false;
}

function findFenceEnd(lines: string[], fenceLine: number): number {
  for (let i = fenceLine + 1; i < lines.length; i++) {
    if ((lines[i] || "").trim().startsWith("```")) {
      return i;
    }
  }
  return -1;
}

function extractHeading(line: string): string | null {
  if (!line.startsWith("#")) return null;
  const match = /^#+\s+(.*)$/.exec(line);
  return match ? match[1].trim() : null;
}

function parseFenceTitle(openingLine: string): string {
  const match = FENCE_TITLE_DOUBLE.exec(openingLine) || FENCE_TITLE_SINGLE.exec(openingLine);
  return match ? match[1].trim() : "";
}
