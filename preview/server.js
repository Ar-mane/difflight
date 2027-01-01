// The review screen in a normal page, which follows each change of the code: pnpm preview
// For development only: nothing of this folder is in the extension.
// It asks once, then keeps the answers: `--fresh` asks again. GitHub is asked through its CLI, and
// GitLab without an account, so only for public projects.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { text } from 'node:stream/consumers';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { createServer } from 'vite';

const PORT = 5199;
const ANSWERS = '.output/preview-answers.json';
const STYLES = ['src/design.css', 'src/review/review.css'].map((file) => resolve(file));
const READ_QUERIES = ['readDetails', 'readStatuses', 'findPeople'];
// Nothing is ever sent from here: these pull requests are real
const REFUSAL = {
  status: 403,
  answer: { message: 'This is a preview: nothing is sent to GitHub' },
  hasNextPage: false,
  hasToken: true,
};

function readAnswers() {
  try {
    return JSON.parse(readFileSync(ANSWERS, 'utf8'));
  } catch {
    return {};
  }
}

// Read as GitHub will, so that no ".." leads elsewhere
const isInRepository = (path) =>
  new URL(path, 'https://api.github.com').href.startsWith('https://api.github.com/repos/') &&
  path.startsWith('repos/');

const isRead = ({ path, method = 'GET', query }) =>
  query ? READ_QUERIES.includes(query) : method === 'GET' && isInRepository(path);

async function runGithubCli(options, input = '') {
  const cli = spawn('gh', ['api', '--include', ...options]);
  const failure = new Promise((_, reject) => cli.on('error', reject));
  cli.stdin.end(input);
  return Promise.race([Promise.all([text(cli.stdout), text(cli.stderr)]), failure]);
}

async function askGithub({ path, isPage = false, query, variables }, queries) {
  const format = `Accept: application/vnd.github.${isPage ? 'html' : 'full'}+json`;
  const [output, problem] = query
    ? await runGithubCli(
        ['graphql', '--input', '-'],
        JSON.stringify({ query: queries[query], variables }),
      )
    : await runGithubCli([path, '--header', format]);
  const [, head, body] = output.match(/^(HTTP[^]*?)\r?\n\r?\n([^]*)$/) ?? [];
  if (!head) {
    throw new Error(problem);
  }
  return {
    status: Number(head.split(' ')[1]),
    answer: isPage ? body : JSON.parse(body),
    hasNextPage: /^link:.*rel="next"/im.test(head),
    hasToken: true,
  };
}

const isGitlabRead = ({ method, body }) =>
  method === 'GET' || (method === 'POST' && /^\s*query\b/.test(JSON.parse(body ?? '{}').query));

async function askGitlab({ url, method, body }) {
  if (!isGitlabRead({ method, body })) {
    const message = 'This is a preview: nothing is sent to GitLab';
    return { status: 422, text: JSON.stringify({ message }), nextPage: '' };
  }
  const response = await fetch(url, {
    method,
    body,
    headers: { 'Content-Type': 'application/json' },
  });
  return {
    status: response.status,
    text: await response.text(),
    nextPage: response.headers.get('x-next-page') ?? '',
  };
}

/** Answers what the extension gets from GitHub and GitLab. */
function answerHosts() {
  const answers = readAnswers();

  async function askHost(server, question) {
    if (question.url) {
      return askGitlab(question);
    }
    if (!isRead(question)) {
      return REFUSAL;
    }
    const { GITHUB_QUERIES } = await server.ssrLoadModule('/src/hosts/github-queries.ts');
    return askGithub(question, GITHUB_QUERIES);
  }

  async function answer(server, question) {
    const key = JSON.stringify(question);
    if (!answers[key]) {
      const found = await askHost(server, question);
      // A missing file is an answer too. Other failures may not last
      if (found.status !== 200 && found.status !== 404) {
        return found;
      }
      answers[key] = found;
      writeFileSync(ANSWERS, JSON.stringify(answers));
    }
    return answers[key];
  }

  return {
    name: 'difflight:hosts',
    configureServer(server) {
      server.middlewares.use('/ask-host', async (request, response) => {
        try {
          const found = await answer(server, JSON.parse(await text(request)));
          response.end(JSON.stringify(found));
        } catch (error) {
          server.config.logger.error(`No answer: ${error.message}`);
          response.end('null');
        }
      });
    },
  };
}

/** The styles are in the shadow root of the review, where Vite cannot replace them by itself. */
const sendStyles = () => ({
  name: 'difflight:styles',
  hotUpdate({ file }) {
    if (!STYLES.includes(resolve(file))) {
      return undefined;
    }
    const styles = STYLES.map((path) => readFileSync(path, 'utf8')).join('');
    this.environment.hot.send('difflight:styles', styles);
    return [];
  },
});

mkdirSync('.output', { recursive: true });
if (process.argv.includes('--fresh')) {
  rmSync(ANSWERS, { force: true });
}

const server = await createServer({
  configFile: false,
  plugins: [svelte(), answerHosts(), sendStyles()],
  resolve: { alias: { 'wxt/browser': resolve('preview/browser.ts') } },
  optimizeDeps: { entries: ['preview/index.html'] },
  server: { port: PORT, open: process.argv.includes('--no-open') ? false : '/preview/' },
});
await server.listen();
server.printUrls();
