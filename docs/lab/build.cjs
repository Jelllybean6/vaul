const { buildSync } = require('esbuild'),
  fs = require('fs'),
  path = require('path'),
  z = require('zlib');
const read = (file) => fs.readFileSync(file, 'utf8');
const licenses = new Map();
for (const [version, entry] of [
  [1, '../community/dist/index.mjs'],
  [2, '../v2/dist/index.js'],
  [3, '@ui-sdk/react/drawer'],
]) {
  const alias = {
    react: path.resolve('../v2/node_modules/react'),
    'react-dom': path.resolve('../v2/node_modules/react-dom'),
    vaul: path.resolve(entry),
  };
  if (version === 3) alias.vaul = require.resolve(entry, { paths: [path.resolve('../v2')] });
  for (const measure of [true, false]) {
    if (!measure && version === 3) continue;
    const source =
      version === 3
        ? 'export {Drawer, DrawerTrigger,DrawerTitle,DrawerDescription,DrawerBackdrop,DrawerContent,DrawerHandle,DrawerClose} from "vaul"'
        : 'import {Drawer} from "vaul";export const parts=[Drawer.Root,Drawer.Trigger,Drawer.Title,Drawer.Description,Drawer.Overlay,Drawer.Content,Drawer.Handle,Drawer.Close]';
    const options = measure
      ? { stdin: { contents: source, resolveDir: process.cwd() }, format: 'esm', plugins: [] }
      : { entryPoints: ['demo.jsx'], format: 'iife' };
    const opts = {
      ...options,
      alias,
      minify: true,
      metafile: true,
      write: false,
      bundle: true,
      legalComments: 'none',
      define: { VER: String(version), 'process.env.NODE_ENV': '"production"' },
    };
    if (measure) {
      opts.alias = { vaul: alias.vaul };
      opts.external = ['react', 'react-dom'];
    }
    if (process.env.PREVIEW && !measure && version === 2) {
      opts.define.localStorage = 'heightCache';
      opts.banner = {
        js: 'const heightCache={values:new Map(),getItem(k){return this.values.get(k)??null},setItem(k,v){this.values.set(k,v)}};',
      };
    }
    const r = buildSync(opts),
      b = r.outputFiles[0].contents;
    console.log(version, measure ? 'library' : 'site', b.length, z.gzipSync(b, { level: 9 }).length);
    if (measure) continue;
    fs.writeFileSync((process.env.PREVIEW ? '../preview/' : 'site/') + (version === 1 ? 'one' : 'two') + '.js', b);
    for (const f of Object.keys(r.metafile.inputs)) {
      if (!f.includes('node_modules')) continue;
      let dir = path.dirname(path.resolve(f));
      while (dir !== '/') {
        if (fs.existsSync(dir + '/package.json')) {
          const pkg = JSON.parse(read(dir + '/package.json'));
          if (pkg.name) {
            const file = fs.readdirSync(dir).find((s) => /^licen[cs]e(\.md|\.txt)?$/i.test(s));
            if (!file) console.log('missing', pkg.name, dir);
            licenses.set(
              pkg.name + ' ' + pkg.version,
              file ? read(dir + '/' + file) : pkg.license + ' (see license texts above)',
            );
            break;
          }
        }
        dir = path.dirname(dir);
      }
    }
  }
}
fs.writeFileSync(
  'site/notices.txt',
  [
    'Vaul · https://github.com/emilkowalski/vaul · PR #662 and https://github.com/Jelllybean6/vaul',
    read('extra.txt'),
    ...[
      'LICENSE.md',
      'THIRD_PARTY_NOTICES.md',
      ...fs.readdirSync('../community/licenses').map((n) => 'licenses/' + n),
    ].map((n) => read('../community/' + n)),
    ...[...licenses].map(([k, v]) => k + '\n' + v),
  ].join('\n\n'),
);
