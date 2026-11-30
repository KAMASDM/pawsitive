#!/usr/bin/env node
// Read-only production audit. Raw exports live in a private temporary directory
// and are deleted after aggregate metrics have been calculated.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { summarizeRetention } = require('../functions/domain/retention');
const { summarizeGrowth } = require('../functions/domain/growthMetrics');
const { summarizeUsage } = require('../functions/domain/usageMetrics');
const exec = promisify(execFile);
const args = process.argv.slice(2);
const option = name => { const index = args.indexOf(name); return index < 0 ? null : args[index + 1]; };
async function main() {
  const project = option('--project') || JSON.parse(fs.readFileSync(path.join(__dirname, '../.firebaserc'))).projects.default;
  const now = option('--as-of') ? Date.parse(option('--as-of')) : Date.now();
  if (!Number.isFinite(now)) throw new Error('Use a valid ISO date for --as-of.');
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'pawppy-audit-'));
  fs.chmodSync(directory, 0o700);
  try {
    const collections = ['users', 'userPets', 'careRoutines', 'careDays', 'petPosts', 'careFamilies'];
    const paths = ['productEvents', ...collections];
    const results = await Promise.allSettled(paths.map(async name => {
      const file = path.join(directory, `${name}.json`);
      const command = ['database:get', `/${name}`, '--project', project, '--output', file];
      if (name !== 'productEvents') command.push('--shallow');
      await exec('firebase', command, { maxBuffer: 1024 * 1024, timeout: 60000 });
      return JSON.parse(fs.readFileSync(file, 'utf8'));
    }));
    if (results[0].status !== 'fulfilled') throw new Error('Could not read productEvents. Check Firebase CLI login and project access. No remote data was changed.');
    const events = results[0].value;
    const counts = Object.fromEntries(collections.map((name, index) => [name, results[index + 1].status === 'fulfilled' ? Object.keys(results[index + 1].value || {}).length : null]));
    const report = {
      asOf: new Date(now).toISOString(), project,
      scope: 'Read-only RTDB audit. Counts describe parent keys: userPets, careRoutines, careDays and careFamilies count owners; petPosts counts pets with posts. These are not numbers of pets, routines, posts or daily active users.',
      limitations: 'Only measured events appear in usage and retention. Feature events were not captured for every historical account. Internal/test accounts have not been excluded. Missing events do not establish that a feature was never used. Exact-day retention uses UTC and mature windows. Correlation does not establish why people leave.',
      counts, measuredAccounts: Object.keys(events || {}).length,
      growth: summarizeGrowth(events, now), usage: summarizeUsage(events, now), cohorts: summarizeRetention(events, now),
    };
    const text = JSON.stringify(report, null, 2) + '\n';
    if (option('--output')) fs.writeFileSync(option('--output'), text); else process.stdout.write(text);
  } finally { fs.rmSync(directory, { recursive: true, force: true }); }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
