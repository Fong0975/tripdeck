import { vi } from 'vitest';

// Workers are shared between test files (`isolate: false`), so modules cached by
// an earlier file must be dropped for the next file's `vi.mock` calls to apply.
vi.resetModules();
