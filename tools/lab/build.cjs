const fs = require('node:fs');
const path = require('node:path');
const { buildSync } = require('esbuild');
const { execFileSync } = require('node:child_process');
const commit = execFileSync('git', ['rev-parse', '--short=12', 'HEAD'], { encoding: 'utf8' }).trim();
const { metafile } = buildSync({
  entryPoints: ['app.jsx'],
  bundle: true,
  metafile: true,
  minify: true,
  outfile: 'dist/lab.js',
  define: { 'process.env.NODE_ENV': '"production"', __REV__: JSON.stringify(commit) },
});
fs.copyFileSync('index.html', 'dist/index.html');
const notices = [
  '../../LICENSE.md',
  '../../THIRD_PARTY_NOTICES.md',
  ...fs.readdirSync('../../licenses').map((f) => '../../licenses/' + f),
  'third-party.txt',
];
const seen = new Set();
for (const key of Object.keys(metafile.inputs)) {
  if (!key.includes('node_modules/')) continue;
  let dir = path.dirname(path.resolve(key));
  while (dir !== path.dirname(dir)) {
    const pkg = path.join(dir, 'package.json');
    if (fs.existsSync(pkg) && JSON.parse(fs.readFileSync(pkg, 'utf8')).name) {
      const license = fs.readdirSync(dir).find((n) => /^license(\.md|\.txt)?$/i.test(n));
      if (license && !seen.has(dir)) notices.push(path.join(dir, license));
      seen.add(dir);
      break;
    }
    dir = path.dirname(dir);
  }
}
fs.writeFileSync('dist/notices.txt', notices.map((f) => fs.readFileSync(f, 'utf8')).join('\n\n'));
