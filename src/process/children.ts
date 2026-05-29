import { ChildProcess } from "child_process";

// Tracks in-flight subprocesses so extension deactivation can stop them.
export class ChildTracker {
  private children: Set<ChildProcess> = new Set();

  track(child: ChildProcess): void {
    this.children.add(child);
    const drop = () => this.children.delete(child);
    child.on("close", drop);
    child.on("error", drop);
  }

  terminateAll(): void {
    this.children.forEach((child) => {
      try {
        child.kill();
      } catch {
        // Already exited. Nothing actionable.
      }
    });
    this.children.clear();
  }
}
