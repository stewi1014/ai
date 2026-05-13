import * as fs from "node:fs";
import * as path from "node:path";

// ---------------------------------------------------------------------------
// File splitting
// ---------------------------------------------------------------------------

export function splitFilesIntoBatches(
    filePaths: string[],
    cwd: string,
    batchSize: number,
): Array<{ files: string[] }> {
    if (filePaths.length === 0) return [];

    const batches: Array<{ files: string[] }> = [];
    let currentBatchFiles: string[] = [];
    let currentBatchSize = 0;

    for (const fp of filePaths) {
        const resolved = path.isAbsolute(fp) ? fp : path.resolve(cwd, fp);
        let contentSize = 0;
        try {
            const stats = fs.statSync(resolved);
            contentSize = stats.size;
        } catch {
            contentSize = 0;
        }

        // If adding this file would exceed batch_size and we have files already,
        // start a new batch
        if (currentBatchSize > 0 && currentBatchSize + contentSize > batchSize) {
            batches.push({ files: currentBatchFiles });
            currentBatchFiles = [];
            currentBatchSize = 0;
        }

        currentBatchFiles.push(fp);
        currentBatchSize += contentSize;
    }

    // Flush remaining files
    if (currentBatchFiles.length > 0) {
        batches.push({ files: currentBatchFiles });
    }

    return batches;
}
