// ---------------------------------------------------------------------------
// Serialization lock
// ---------------------------------------------------------------------------

// Serializes batch_subagent calls to prevent model conflicts on single-model
// backends like llama.cpp, which only supports one model at a time.
let batchLock: Promise<() => void> = Promise.resolve(() => {}) as Promise<() => void>;

export function acquireBatchLock(): Promise<() => void> {
    const prev = batchLock;
    let release: (() => void) | null = null;
    batchLock = new Promise((resolve) => {
        release = () => resolve();
    });
    return prev.then(() => release!);
}
