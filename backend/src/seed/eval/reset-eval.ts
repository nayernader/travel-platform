// Reset after (or between) evaluation runs: removes all evaluation data and seeds it again for D,
// so every "Yes - restore" row of the Seed List is back to its starting state.
//   npm run reset:eval -- 2026-12-16
import { readEvalDate } from './eval-common';
import { runEvalSeed } from './seed-eval';

console.log('Resetting the evaluation data (everything is removed and seeded again)...');
runEvalSeed(readEvalDate())
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Reset failed:', err);
    process.exit(1);
  });
