// Entry for workerd: answers every request with the smoke result.
import { smoke } from './smoke.js';

export default {
  async fetch() {
    return new Response(await smoke());
  },
};
