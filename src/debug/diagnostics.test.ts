import {addDiagnosticEvent, buildDiagnosticReport, clearDiagnosticEvents} from './diagnostics';

describe('diagnostic report privacy', () => {
  beforeEach(() => clearDiagnosticEvents());

  it('includes only approved diagnostic event labels', () => {
    addDiagnosticEvent('Studio preview opened');
    const report = buildDiagnosticReport({platform: 'android', debugEnabled: true});
    expect(report).toContain('Studio preview opened');
    expect(report).toContain('Debug mode enabled: yes');
  });

  it('strips URL and credential punctuation from event labels', () => {
    addDiagnosticEvent('https://example.com/live?key=secret-value');
    const report = buildDiagnosticReport({platform: 'android', debugEnabled: true});
    expect(report).not.toContain('https://');
    expect(report).not.toContain('?key=');
    expect(report).not.toContain('secret-value');
  });

  it('does not invent events when the log is empty', () => {
    const report = buildDiagnosticReport({platform: 'android', debugEnabled: false});
    expect(report).toContain('No approved diagnostic events recorded.');
    expect(report).toContain('Debug mode enabled: no');
  });
});
