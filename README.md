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
npm install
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

Place the numbered frame asset manifests and their corresponding image files in `src/assets/sequence/`. The sequence loader sorts the frame assets by their frame number.
