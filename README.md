![Vaul: Three stacked drawer panels with visible drag handles](docs/drawer.svg)

# Vaul

[**Open Vaul Lab ↗**](https://jelllybean6.github.io/vaul/lab/) · [Lab setup and test instructions](tools/lab/README.md)

An unstyled drawer for React. Open it from any edge, drag it between snap points, or nest a second drawer inside the first.

**Independent community fork** of [Emil Kowalski’s Vaul](https://github.com/emilkowalski/vaul). This project starts from the Radix-based 1.x implementation. It is not an official release or the upstream [Vaul 2 proposal](https://github.com/emilkowalski/vaul/pull/662).

[Development notes](docs/maintenance.md) · [Examples](test/src/app) · [Report a bug](https://github.com/Jelllybean6/vaul/issues/new) · [MIT](LICENSE.md)

## Try the fork locally (Node 24)

There is no separate npm release yet. Installing `vaul` from the registry gives you the upstream package, not this fork.

```sh
git clone https://github.com/Jelllybean6/vaul.git
cd vaul
npm install -g pnpm@10.34.10
pnpm install --frozen-lockfile
pnpm build
pnpm --dir test dev --hostname 127.0.0.1
```

Open [localhost:3000](http://127.0.0.1:3000) and try [snap points](http://127.0.0.1:3000/with-snap-points) or [nested drawers](http://127.0.0.1:3000/nested-drawers). The example app uses the local build. Rebuild after changing the library.

## A minimal drawer

The example uses inline styles, so no CSS framework is required. The trigger opens the drawer, the title names it for assistive technology, and the close button offers an alternative to dragging.

```tsx
'use client';

import { Drawer } from 'vaul';

export function Details() {
  return (
    <Drawer.Root>
      <Drawer.Trigger>View details</Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Overlay style={{ position: 'fixed', inset: 0, background: '#0006' }} />
        <Drawer.Content style={{
          position: 'fixed', bottom: 0, left: 0, right: 0,
          padding: 24, borderRadius: '20px 20px 0 0', background: 'white', color: '#171717',
        }}>
          <Drawer.Handle />
          <Drawer.Title>Order details</Drawer.Title>
          <Drawer.Description>Your order is ready for pickup.</Drawer.Description>
          <Drawer.Close>Done</Drawer.Close>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
```

## Contributing

Start with one reproducible behavior. Include the browser, input method, React version, expected result and a small example. Keep unrelated migrations out of the fix. See the [test commands and review criteria](docs/maintenance.md).

Created by [Emil Kowalski](https://github.com/emilkowalski) and [contributors](https://github.com/emilkowalski/vaul/graphs/contributors). See the [original MIT license](LICENSE.md) and [third-party notices](THIRD_PARTY_NOTICES.md).
