import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export async function withOfflineChrome(check) {
  const directory = await mkdtemp(join(tmpdir(), 'pianorealm-ivory-chrome-'));
  let chrome;
  try {
    chrome = spawn(process.env.CHROME_BIN || 'google-chrome', [
      '--headless', '--no-first-run', '--disable-background-networking', '--remote-debugging-pipe',
      '--force-prefers-reduced-motion=no-preference', `--user-data-dir=${directory}/profile`,
      ...(process.env.CHROME_TEST_NO_SANDBOX === '1' ? ['--no-sandbox'] : []),
    ], { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] });
    let errors = '';
    chrome.stderr.on('data', chunk => { errors = (errors + chunk).slice(-5000); });
    const pending = new Map();
    let next = 0;
    let input = '';
    chrome.stdio[4].setEncoding('utf8').on('data', chunk => {
      input += chunk;
      let end;
      while ((end = input.indexOf('\0')) >= 0) {
        const response = JSON.parse(input.slice(0, end));
        input = input.slice(end + 1);
        const callback = pending.get(response.id);
        if (!callback) continue;
        pending.delete(response.id);
        clearTimeout(callback.timeout);
        if (response.error) callback.reject(new Error(JSON.stringify(response.error)));
        else callback.resolve(response.result);
      }
    });
    chrome.on('exit', code => {
      for (const callback of pending.values()) {
        clearTimeout(callback.timeout);
        callback.reject(new Error(`Chrome exited (${code})\n${errors}`));
      }
      pending.clear();
    });
    function request(method, params = {}, sessionId) {
      return new Promise((resolve, reject) => {
        const id = ++next;
        const timeout = setTimeout(() => {
          pending.delete(id);
          reject(new Error(`Timed out: ${method}\n${errors}`));
        }, 60000);
        pending.set(id, { resolve, reject, timeout });
        chrome.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
      });
    }

    console.log((await request('Browser.getVersion')).product);
    const { targetId } = await request('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await request('Target.attachToTarget', { targetId, flatten: true });
    const send = (method, params) => request(method, params, sessionId);
    async function evaluate(expression) {
      const { result, exceptionDetails } = await send('Runtime.evaluate', {
        expression, returnByValue: true, awaitPromise: true,
      });
      assert(!exceptionDetails, exceptionDetails?.exception?.description ?? result.description ?? exceptionDetails?.text);
      return result.value;
    }
    await send('Page.enable');
    await send('Network.enable');
    await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
    return await check({ directory, send, evaluate });
  } finally {
    if (chrome && chrome.exitCode === null) {
      chrome.kill();
      await new Promise(resolve => chrome.once('exit', resolve));
    }
    await rm(directory, { recursive: true, force: true, maxRetries: 3 });
  }
}
