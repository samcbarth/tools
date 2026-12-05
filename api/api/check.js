// Vercel Function: same handler as the Cloudflare Worker.
import { handle } from '../src/handler.js';

const run = request => handle(request, process.env);
export const POST = run;
export const OPTIONS = run;
export const GET = run;
