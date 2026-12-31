# Design system

These are the visual rules. Principles and wording are in [PRODUCT.md](PRODUCT.md).

The base is [Tocas UI](https://tocas-ui.com/) 5.0.2, loaded from a CDN in `src/app/layout.tsx`. All of the project's own styles are in `src/styles/globals.css`.

## Colour

| Use | Value | Variable |
| --- | --- | --- |
| Primary: main buttons, brand name, editor frame | `#147d43` | `--app-primary` |
| Primary on hover | `#106537` | none yet |
| Page background | `#f8f9fa` | `--app-bg` |
| Text | `#183327` | `--app-text` |
| Dividers | `#d8e2dc` | `--app-border` |
| Input border | `#9dad9f` | none yet |
| Keyboard focus | `#2968b2` | none yet |

- White on the primary colour has a contrast of 5.19:1, and text on the page background has 12.92:1. Both meet WCAG AA.
- The focus ring is blue so that it stands out from the green buttons. Do not remove the `:focus-visible` outline.
- LINE, Discord and Google buttons use each platform's colour. Use those colours only for signing in and linking.
- There is only a light theme.

### Category colours

The eight defaults are in `src/app/(dashboard)/lists/new/page.tsx`:

`#ef4444`, `#f97316`, `#eab308`, `#22c55e`, `#06b6d4`, `#3b82f6`, `#8b5cf6`, `#ec4899`

Their contrast with white is only 1.92 to 4.23, so **never use them for text**. Use them for a dot or a block of colour, with the category name beside it.

## Type

`'Noto Sans TC', system-ui, sans-serif`. The project loads no web font, so people without Noto Sans TC see their system font. Layouts must not depend on exact text widths.

Headings and small text use Tocas's `ts-header`, `is-small`, `is-large` and `is-huge`. Body text has a line height of 1.7.

## Spacing and corners

- Use multiples of `0.25rem`. The common ones are `0.75rem`, `1rem` and `1.5rem`.
- Use `app-stack` for a column and `app-actions` for a row of buttons. Do not write another flex layout for these.
- Corner radius: inputs `0.35rem`, navigation items `0.4rem`, the editor `0.5rem`.

## Components

- Put one `is-primary` button in a section. Secondary actions use `is-outlined`, and deleting uses `is-negative is-outlined`.
- Sign-in buttons use `is-line`, `is-discord` and `is-google`.
- Inputs use `app-field` and need a visible label. A placeholder is not a label.
- For options that need an explanation, put `app-choice` inside a `fieldset` with `app-choices`. Keep the native radio buttons so that the arrow keys work.
- The goal editor uses `app-editor` with a thick green frame, which shows what is being edited.
- A finished goal has a tick and a line through it, so colour is not the only sign.
- Status messages need `role="status"` for screen readers.

## Phones and motion

- At 768px and below, the sidebar moves to the top and columns become one.
- Input text on phones is at least 16px, or iOS zooms the page.
- All animation stops when the system asks for reduced motion.

## Adding a page

1. Start with Tocas classes and the existing `app-*` classes.
2. Use CSS variables for colour. If a colour will be used again, add it to `:root` first.
3. Do not add `style=`. The only exception is a value known at run time, such as a category colour.
4. Go through the page with a keyboard, then check it at 390px wide.

## Known gaps

Do not copy these:

- Icons on the home page use `--ts-primary-500`, which is Tocas blue instead of the brand green.
- `src/` has 98 uses of `style=`, mostly spacing and alignment. They can become classes over time.
- Nothing uses `Button` and `Card` in `src/components/ui`; pages write `ts-button` directly. Until someone decides to adopt or delete them, follow the existing pages.
- The input border has a contrast of 2.36:1 with white, below the 3:1 that WCAG asks for on controls.
- Primary buttons still have Tocas's dark border, which does not match the primary colour.
