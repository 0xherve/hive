---
name: design
description: Default visual taste for any UI, page, HTML report or artifact. Use when building, restyling or reviewing an interface and the project has no design system of its own.
---

Calm, compact, Vercel-level polish. Looks designed by one person, with no tells of generated UI.

## Precedence

The project's design system and existing screens win. Read them first and match their tokens, components and terms. Apply this taste only where the project is silent, and to break ties.

## Build

- Use the component library the project ships (shadcn, Base UI) as shipped. Change tokens to fit; leave component internals alone.
- Style with utility classes (Tailwind). No side CSS files.
- Every value comes from a token: one radius scale, one type scale, one spacing scale, colors by role. No hard-coded colors or arbitrary values.
- One component per job and one term per UI thing. Reuse before creating.
- Before a significant UI, show a quick HTML preview of the plan and wait for review.

## Color

- Neutral stone base: off-black in dark, off-white in light. One vivid brand color and no second accent.
- Status colors are classic and vivid (green, red, yellow) and pass contrast. Color carries status, nothing else.
- Dark mode is first class and tuned on its own. Theme through tokens, never scattered `dark:` overrides. No white surfaces in dark mode.
- Contrast is enough to read, never extreme.

## Surfaces

- Focus shows as a solid, clearer border. No rings, no glow. Inputs stay flat and never lift.
- Cut the tells: dots in badges, underlined text or underlined tabs (use full tabs), shadows on everything, glow, gradients, wrapper cards, generic cards, emojis.
- Cut icon clutter. A banner that says "error" needs no error icon. Show keyboard hints only where they pay off.
- Slightly rounded corners, never sharp. Badges short, padding never cramped.

## Layout

- Fill the width. No dead side space and no narrow content column.
- Give every page a header.
- Put tables in a wrapper with a clear row hover and pagination.
- Prefer sheets and drawers to modals. Never open a dialog on top of a sheet.
- Sheets and dialogs keep the title and footer fixed while the body scrolls.
- Place the required marker next to its label.
- Align edges and keep spacing proportionate.

## States

Every data view has loading, empty and error states. Design them with the same care as the happy path.

## Motion

Simple, smooth, light for sidebars, sheets and dialogs. If it feels heavy, halve the duration and distance.

## Reports and artifacts

Same rules, tighter: a few CSS custom properties for background, surface, text, border and status. Color only for status, enough width for the content, no gradients or decoration.

## Review

Walk the result once as a reviewer: tokens only, tells removed, dark mode checked, three states present.
