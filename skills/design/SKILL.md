---
name: design
description: Visual taste for HTML reports, plans and simple apps.
disable-model-invocation: true
---

# Design

Calm, clean pages that look designed by one person.

## Rules

- Every value comes from a token: one type scale, one spacing scale, one radius scale, colors by role.
- Use consistent color, font and spacing tokens across the project.
- Fill the width. No narrow column and no dead side space.
- Slightly rounded corners. Focus shows as a clearer solid border.
- Keep motion short and light.
- Use neutral base colors and system fonts.

## Reports and plans

- An editorial document, not a dashboard. Strong type scale and generous spacing.
- A few CSS custom properties: background, surface, text, muted text, border and status colors.
- Inline CSS and system fonts. It works opened locally, with no JavaScript.
- Semantic HTML, responsive, and readable when printed.
- Cards only when they improve grouping.

## Patterns to avoid

- Gradients, glow, and shadows on everything.
- Wrapper cards and generic cards.
- Dots in badges, underlined tabs and focus rings.
- Icons that repeat the text, like an error icon on an error banner.
- Emojis and decorative chrome.
- Hard-coded colors and arbitrary values.
- A dialog opened on top of a sheet.
