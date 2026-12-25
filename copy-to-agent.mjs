import { resolve } from 'node:path';
import { generate } from './agent.mjs';

const args = process.argv.slice(2);
const update = args.includes('--update');
const withComponent = args.includes('--with-component');
const target = args.find((arg) => !arg.startsWith('-'));

if (!target) {
  throw new Error('Usage: node copy-to-agent.mjs <agent directory containing app.json> [--with-component] [--update]');
}
const outputs = await generate(resolve(target), { update, withComponent });
console.log(outputs.join('\n'));
