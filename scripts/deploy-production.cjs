#!/usr/bin/env node
// Pin the exact tested artifact to an immutable draft before publishing it.
// Local Netlify CLI builds otherwise use DEPLOY_ID=0 and skip asset retention.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const asset = /^assets\/[a-zA-Z0-9_.-]+\.(?:js|mjs|css|svg|png|jpg|jpeg|webp|woff2?)$/;
const origin = /^https:\/\/[a-f0-9]{24}--pawppy\.netlify\.app$/;

function netlifyJson(args) {
  const result = execFileSync('netlify', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 10 * 1024 * 1024 });
  return JSON.parse(result);
}

async function main() {
  const siteId = process.env.NETLIFY_SITE_ID || JSON.parse(fs.readFileSync(path.join(root, '.netlify/state.json'), 'utf8')).siteId;
  const site = netlifyJson(['api', 'getSite', '--data', JSON.stringify({ site_id: siteId })]);
  if (site.ssl_url !== 'https://pawppy.in') throw new Error('The linked Netlify project is not pawppy.in.');
  const published = site.published_deploy?.deploy_ssl_url;
  if (!origin.test(published || '')) throw new Error('Could not identify the current published release.');
  const env = { ...process.env, PAWPPY_PUBLISHED_DEPLOY_URL: published };
  delete env.NETLIFY;
  delete env.DEPLOY_ID;
  execFileSync('npm', ['run', 'build'], { cwd: root, env, stdio: 'inherit' });
  const currentAssets = fs.readdirSync(path.join(root, 'build/assets')).map(name => `assets/${name}`).filter(name => asset.test(name));
  execFileSync(process.execPath, ['scripts/retain-deploy-assets.cjs', '--verify-history'], { cwd: root, env, stdio: 'inherit' });
  const version = JSON.parse(fs.readFileSync(path.join(root, 'build/version.json'), 'utf8'));
  if (!version.buildId || version.buildId === '0') throw new Error('The release must have a unique build ID.');

  console.log('Uploading the release artifact to an immutable preview…');
  const preview = netlifyJson(['deploy', '--no-build', '--site', siteId, '--message', 'Square service result cards release artifact', '--json']);
  if (!origin.test(preview.deploy_url || '')) throw new Error('Invalid preview deploy origin.');
  const remoteVersion = await fetch(`${preview.deploy_url}/version.json`, { cache: 'no-store', signal: AbortSignal.timeout(30000) }).then(response => response.json());
  if (remoteVersion.buildId !== version.buildId) throw new Error('The uploaded artifact has the wrong build ID.');
  const retained = JSON.parse(fs.readFileSync(path.join(root, 'build/release-assets.json'), 'utf8'));
  // JSON is intentionally outside the service-worker precache. Pinning its
  // provenance changes no JS, CSS or worker bytes between preview and production.
  const releases = [{ origin: preview.deploy_url, assets: currentAssets }, ...retained.releases].slice(0, 3);
  fs.writeFileSync(path.join(root, 'build/release-assets.json'), JSON.stringify({ releases }, null, 2));
  console.log(`Publishing build ${version.buildId} with ${releases.length - 1} prior releases retained…`);
  const production = netlifyJson(['deploy', '--no-build', '--prod', '--site', siteId, '--message', 'Compact square service result cards', '--json']);
  const result = { buildId: version.buildId, preview, production };
  fs.writeFileSync(path.join(root, '.netlify/last-release.json'), JSON.stringify(result, null, 2));
  const live = await fetch('https://pawppy.in/version.json', { cache: 'no-store', signal: AbortSignal.timeout(30000) }).then(response => response.json());
  if (live.buildId !== version.buildId) throw new Error('Production has not returned the published build ID yet. Check .netlify/last-release.json before retrying a deploy.');
  console.log(JSON.stringify({ url: 'https://pawppy.in', buildId: version.buildId, deployId: production.deploy_id, artifactOrigin: preview.deploy_url, retainedReleases: releases.length - 1 }, null, 2));
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
