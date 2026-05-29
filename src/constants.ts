// GCC-style linter diagnostic: path:line:col: severity: message
export const DIAGNOSTIC_REGEX = /^(.*?):(\d+):(\d+):\s+(warning|error):\s+(.*)$/;

// `title:"..."` / `title:'...'` attribute on a fence opening line.
export const FENCE_TITLE_DOUBLE = /title:\s*"([^"]*)"/;
export const FENCE_TITLE_SINGLE = /title:\s*'([^']*)'/;

export const LINTER_DEBOUNCE_MS = 300;
