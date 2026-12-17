type DiagnosticEvent = {
  timestamp: string;
  event: string;
};

const events: DiagnosticEvent[] = [];
const MAX_EVENTS = 200;

// Diagnostics deliberately accept only fixed labels authored in the app.
// Arbitrary strings, URLs, exception messages and user-provided text are discarded.
const ALLOWED_EVENTS = new Set([
  'Debug mode enabled',
  'Studio preview opened',
  'Screen capture permission granted',
  'Screen capture permission denied',
  'Stream start requested',
  'Stream stopped',
  'Streaming service error',
  'Destination connected',
  'Destination disconnected',
  'Destination connection failed',
  'Audio permission denied',
  'Camera permission denied',
]);

export function addDiagnosticEvent(event: string): void {
  if (!ALLOWED_EVENTS.has(event)) return;
  events.push({timestamp: new Date().toISOString(), event});
  if (events.length > MAX_EVENTS) events.shift();
}

export function clearDiagnosticEvents(): void {
  events.length = 0;
}

export function buildDiagnosticReport(options: {platform: string; debugEnabled: boolean}): string {
  return [
    'GameStream Hub Diagnostic Report',
    'Report format: 1',
    `Generated: ${new Date().toISOString()}`,
    `Platform: ${options.platform}`,
    `Debug mode enabled: ${options.debugEnabled ? 'yes' : 'no'}`,
    'Privacy: only approved diagnostic labels are included. Stream keys, passwords, destination URLs and user content are excluded.',
    '',
    'Events:',
    ...(events.length ? events.map(item => `[${item.timestamp}] ${item.event}`) : ['No approved diagnostic events recorded.']),
    '',
    'Device model, OS build, native crash traces and streaming metrics will be added with native diagnostics integration.',
  ].join('\n');
}
