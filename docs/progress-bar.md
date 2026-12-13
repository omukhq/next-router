# The progress bar

A thin bar at the window's top while a page move runs. It is a `<progress>` element, fixed in place, so it never
moves the page. One `<ProgressBar />` in the root layout draws it for every move: `Link`, `router.push`,
`router.replace`, and the moves Next starts by itself.

```tsx
// app/layout.tsx
<body>
  <ProgressBar />
  {children}
</body>
```

The bar brings its own small style (React 19 puts it in the page once). It needs no CSS import and no Tailwind.

## Colour and height

Two CSS custom properties change it. Set them on `:root`, or on any element above the bar:

```css
:root {
  --omuk-progress-bar-color: #1e5eff; /* default: var(--color-accent), then the text colour */
  --omuk-progress-bar-height: 3px;    /* default: 2px */
}
```

- With Omuk UI, the bar takes the accent colour (`--color-accent`) with no setting.
- Without a colour, it takes the text colour (`currentColor`), so it shows on every background.

## Dark mode

Set the colour again for the dark theme:

```css
:root {
  --omuk-progress-bar-color: #1e5eff;
}

@media (prefers-color-scheme: dark) {
  :root {
    --omuk-progress-bar-color: #8fb0ff;
  }
}

/* Or with a theme attribute */
[data-theme='dark'] {
  --omuk-progress-bar-color: #8fb0ff;
}
```

## Tailwind

Point the property at a theme colour in your CSS:

```css
/* app/globals.css */
@import 'tailwindcss';

:root {
  --omuk-progress-bar-color: var(--color-blue-600);
  --omuk-progress-bar-height: 3px;
}
```

## Your own class

`className` adds a class to the bar, for anything the two properties do not cover. Use both classes in the selector,
so your rule wins over the bar's own:

```tsx
<ProgressBar className="top-bar" />
```

```css
/* Above a sticky header with z-index 200 (the bar's own is 100) */
.omuk-progress-bar.top-bar {
  z-index: 300;
}

/* A glow on the filled part */
.omuk-progress-bar.top-bar::-webkit-progress-value {
  box-shadow: 0 0 8px var(--omuk-progress-bar-color);
}
.omuk-progress-bar.top-bar::-moz-progress-bar {
  box-shadow: 0 0 8px var(--omuk-progress-bar-color);
}
```

Style the filled part through `::-webkit-progress-value` (Chrome, Safari, Edge) and `::-moz-progress-bar` (Firefox).
The bar's empty part is transparent.

## When it shows

| Step | Time |
|---|---|
| A move starts | The bar waits: a move that ends in 150 ms shows nothing. |
| After 150 ms | It fades in at 10% and creeps toward 90%. |
| The new page is on screen | It fills, stays 200 ms, then fades out in 200 ms. |
| No page in 15 s | It ends. |

It does not show for a move to the current address, a change to the search part only, Back or Forward, or a plain
`<a>`. The [API reference](api.md#progressbar-) lists every case.

## Screen readers and motion

- A screen reader hears the bar's name, "Loading". Change it with `label`: `<ProgressBar label="Chargement" />`.
- With reduced motion turned on, the bar does not slide: each step shows at once.
