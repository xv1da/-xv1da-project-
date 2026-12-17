type DiagnosticEvent = {timestamp: string; event: string};
const events: DiagnosticEvent[] = [];
const MAX_EVENTS = 200;

/** Accept fixed, non-sensitive event labels only. Never pass credentials or raw user content. */
export function addDiagnosticEvent(event: string): void {
  const safeEvent = event.replace(/[^a-zA-Z0-9 _.-]/g, '').slice(0, 100);
  events.push({timestamp: new Date().toISOString(), event: safeEvent});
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
    'Privacy: stream keys, passwords, destination URLs and user content are intentionally excluded.',
    '',
    'Events:',
    ...(events.length ? events.map(item => `[${item.timestamp}] ${item.event}`) : ['No diagnostic events recorded.']),
    '',
    'Device model, OS build, native crash traces and streaming metrics will be added with native diagnostics integration.',
  ].join('\n');
}
