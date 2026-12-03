# Uni Design

A cinematic architecture and interiors portfolio featuring a scroll-controlled image sequence, studio information, services, selected work, and contact details.

## Tech stack

- React and TypeScript
- TanStack Start and TanStack Router
- Vite
- Tailwind CSS
- GSAP ScrollTrigger for scroll-driven animation
- Lenis for smooth scrolling
- HTML Canvas for the image sequence

## Development

Install dependencies:

```bash
npm ci
```

Start the development server:

```bash
npm run dev
```

Run the production build:

```bash
npm run build
```

Run lint checks:

```bash
npm run lint
```

Run tests:

```bash
npm test
```

## Image sequence

The scroll-controlled hero uses 84 numbered PNG frames stored in `public/frames/`:

- `ezgif-frame-001.png` through `ezgif-frame-084.png`
- The public URLs are generated in `src/lib/sequence-frame-assets.ts` and served from `/frames/`.
- The test suite checks the expected frame count and URL naming.

Keep the filenames zero-padded to three digits so the frame sequence remains in order.
