// Starts a Chrome of its own, without a window and signed out, and talks to it
import { spawn } from 'node:child_process';

const CHROME_PATHS = {
  win32: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  linux: 'google-chrome',
};

const CHROME_OPTIONS = [
  '--headless=new',
  '--remote-debugging-pipe',
  '--enable-unsafe-extension-debugging',
  '--no-first-run',
  '--window-size=1400,900',
];

// https://chromedevtools.github.io/devtools-protocol: each message ends with a zero
function connect(input, output) {
  const answers = new Map();
  let received = '';
  let lastId = 0;

  output.setEncoding('utf8').on('data', (text) => {
    const messages = (received + text).split('\0');
    received = messages.pop();
    for (const message of messages) {
      const { id, ...answer } = JSON.parse(message);
      answers.get(id)?.(answer);
      answers.delete(id);
    }
  });

  return async (method, params = {}, sessionId = undefined) => {
    lastId += 1;
    const id = lastId;
    const answer = new Promise((resolve) => answers.set(id, resolve));
    input.write(`${JSON.stringify({ id, method, params, sessionId })}\0`);
    const { result, error } = await answer;
    if (error) {
      throw new Error(`${method}: ${error.message}`);
    }
    return result;
  };
}

async function openPage(send, url) {
  const { targetId } = await send('Target.createTarget', { url });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });

  async function run(expression) {
    const options = { expression, awaitPromise: true, returnByValue: true };
    const { result, exceptionDetails } = await send('Runtime.evaluate', options, sessionId);
    if (exceptionDetails) {
      throw new Error(exceptionDetails.exception?.description);
    }
    return result.value;
  }

  async function takePicture() {
    const { data } = await send('Page.captureScreenshot', {}, sessionId);
    return Buffer.from(data, 'base64');
  }

  return { run, takePicture };
}

export function startChrome(profile) {
  const path = process.env.CHROME_PATH ?? CHROME_PATHS[process.platform];
  const chrome = spawn(path, [...CHROME_OPTIONS, `--user-data-dir=${profile}`], {
    stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'],
  });
  const [, , , input, output] = chrome.stdio;
  const send = connect(input, output);

  async function close() {
    const isClosed = new Promise((resolve) => chrome.once('exit', resolve));
    await send('Browser.close').catch(() => chrome.kill());
    await isClosed;
  }

  return { send, openPage: (url) => openPage(send, url), close };
}
