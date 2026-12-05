// Entry for Node, Bun and Deno: prints 'ok' or exits with the error.
import { smoke } from './smoke.js';

console.log(await smoke());
