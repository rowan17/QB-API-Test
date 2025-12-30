#!/usr/bin/env node
import { runHistory } from './historyLoad';
import { runDelta } from './deltaSync';

const cmd = process.argv[2];
if (!cmd) {
  console.log('Usage: npm run dev -- <history|delta> [limit]');
  process.exit(1);
}
if (cmd === 'history') {
  const limitArg = process.argv[3];
  runHistory(limitArg ? Number(limitArg) : undefined).catch(err => { console.error(err); process.exit(1); });
} else if (cmd === 'delta') {
  runDelta().catch(err => { console.error(err); process.exit(1); });
} else {
  console.log('Unknown command');
  process.exit(1);
}
