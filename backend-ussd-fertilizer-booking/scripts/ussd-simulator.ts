import { randomUUID } from 'node:crypto';
import { createInterface } from 'node:readline';
import { env } from '../src/config/env';

/**
 * A phone in the terminal, for testing without a real USSD code.
 * Start the API first, then:  npm run ussd -- 0754000111
 */
async function main() {
  const phoneNumber = process.argv[2] ?? '0754000111';
  const url = new URL(`http://localhost:${env.port}/api/ussd/callback`);
  if (env.ussdCallbackKey) url.searchParams.set('key', env.ussdCallbackKey);

  const terminal = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const lines = terminal[Symbol.asyncIterator]();
  const sessionId = randomUUID();
  const answers: string[] = [];

  for (;;) {
    const response = await fetch(url, {
      method: 'POST',
      // Same format as the real gateway: form fields, answers joined with "*".
      body: new URLSearchParams({
        sessionId,
        phoneNumber,
        text: answers.join('*'),
      }),
    });
    const body = await response.text();
    console.log(`\n${body.replace(/^(CON|END) /, '')}\n`);
    if (!body.startsWith('CON ')) break;
    process.stdout.write('> ');
    const line = await lines.next();
    if (line.done) break; // input closed: hang up
    answers.push(line.value);
  }
  terminal.close();
}

main().catch((error: Error) => {
  console.error('Is the API running?', error.message);
  process.exitCode = 1;
});
