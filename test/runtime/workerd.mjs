// Bundles worker.js with the installed package and runs it on workerd via Miniflare.
import { Miniflare } from 'miniflare';
import { rolldown } from 'rolldown';

const build = await rolldown({ input: 'worker.js', platform: 'neutral', logLevel: 'warn' });
const { output } = await build.generate({ format: 'esm' });
await build.close();

const worker = new Miniflare({
  modules: true,
  script: output[0].code,
  compatibilityDate: '2026-01-01',
});
try {
  const response = await worker.dispatchFetch('http://smoke.test/');
  const body = await response.text();
  if (response.status !== 200 || body !== 'ok') {
    throw new Error(`workerd: HTTP ${response.status}: ${body}`);
  }
  console.log(body);
} finally {
  await worker.dispose();
}
