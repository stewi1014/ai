import * as fs from "node:fs";
import * as path from "node:path";

// ---------------------------------------------------------------------------
// File reading
// ---------------------------------------------------------------------------

export function readFileContents(filePaths: string[], cwd: string): string {
    if (!filePaths || filePaths.length === 0) return "";

    const lines: string[] = [];
    for (const fp of filePaths) {
        const resolved = path.isAbsolute(fp) ? fp : path.resolve(cwd, fp);
        try {
            const content = fs.readFileSync(resolved, "utf-8");
            lines.push(`--- BEGIN FILE: ${fp} ---`);
            lines.push(content);
            lines.push(`--- END FILE: ${fp} ---`);
        } catch {
            lines.push(`--- FILE NOT FOUND: ${fp} ---`);
        }
    }
    lines.push("");
    return lines.join("\n");
}

// ---------------------------------------------------------------------------
// File splitting
// ---------------------------------------------------------------------------

export function splitFilesIntoBatches(
    filePaths: string[],
    cwd: string,
    batchSize: number,
    globalTask: string,
): Array<{ task: string; fileContents: string; files: string[] }> {
    if (filePaths.length === 0) return [];

    const batches: Array<{ task: string; fileContents: string; files: string[] }> = [];
    let currentBatchFiles: string[] = [];
    let currentBatchSize = 0;

    for (const fp of filePaths) {
        const resolved = path.isAbsolute(fp) ? fp : path.resolve(cwd, fp);
        let contentSize = 0;
        try {
            const content = fs.readFileSync(resolved, "utf-8");
            contentSize = Buffer.byteLength(content, "utf-8");
        } catch {
            contentSize = 0;
        }

        // If adding this file would exceed batch_size and we have files already,
        // start a new batch
        if (currentBatchSize > 0 && currentBatchSize + contentSize > batchSize) {
            const fileContents = readFileContents(currentBatchFiles, cwd);
            batches.push({ task: globalTask, fileContents, files: currentBatchFiles });
            currentBatchFiles = [];
            currentBatchSize = 0;
        }

        currentBatchFiles.push(fp);
        currentBatchSize += contentSize;
    }

    // Flush remaining files
    if (currentBatchFiles.length > 0) {
        const fileContents = readFileContents(currentBatchFiles, cwd);
        batches.push({ task: globalTask, fileContents, files: currentBatchFiles });
    }

    return batches;
}
