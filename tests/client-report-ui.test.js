import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../src/toast.js', () => ({ showToast: vi.fn() }));

import { showToast } from '../src/toast.js';
import { t } from '../src/i18n.js';
import { store } from '../src/store.js';
import { exportClientReport } from '../src/client-report-ui.js';

const PATH = '/Users/me/Documents/Report Acme.pdf';

async function exportWith(saveResult, revealResult = { ok: true }, platform = 'darwin') {
  window.weTimer = { platform };
  window.weReport = {
    savePdf: vi.fn(async () => saveResult),
    reveal: vi.fn(async () => revealResult)
  };
  const client = store.addClient('Acme', 50);
  const log = {
    id: 'l1', clientId: client.id, projectId: null, description: 'Work', billable: true, paid: false, rate: 50,
    startTime: new Date(2026, 9, 1, 9).toISOString(), endTime: new Date(2026, 9, 1, 10).toISOString(), duration: 3600
  };
  await exportClientReport([log], client.id, 'all');
}

describe('message after a client report is saved', () => {
  beforeEach(() => showToast.mockClear());

  it('shows the path and opens the folder at a click', async () => {
    await exportWith({ ok: true, filePath: PATH });
    const [message, options] = showToast.mock.calls[0];
    expect(message).toBe(t('creport-saved'));
    expect(options.detail).toBe(PATH);
    expect(options.actionLabel).toBe(t('creport-reveal-mac'));
    await options.onAction();
    expect(window.weReport.reveal).toHaveBeenCalledWith(PATH);
    expect(showToast).toHaveBeenCalledTimes(1);
  });

  it('does not mention Finder on Windows', async () => {
    await exportWith({ ok: true, filePath: PATH }, { ok: true }, 'win32');
    expect(showToast.mock.calls[0][1].actionLabel).toBe(t('creport-reveal'));
  });

  it('says so when the file has been moved or deleted', async () => {
    await exportWith({ ok: true, filePath: PATH }, { ok: false });
    await showToast.mock.calls[0][1].onAction();
    expect(showToast).toHaveBeenLastCalledWith(t('creport-reveal-missing'), { type: 'error' });
  });

  it('stays silent when the save window is cancelled', async () => {
    await exportWith({ ok: false, canceled: true });
    expect(showToast).not.toHaveBeenCalled();
  });
});
