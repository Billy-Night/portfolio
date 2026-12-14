# Buttons

Use the shared components for calls to action and directional controls. Their
styles live in `src/styles/05-buttons.css`.

```astro
---
import Button from "./Button.astro";
import ArrowButton from "./ArrowButton.astro";
---

<Button href="/services">View services</Button>
<Button variant="secondary" href="/projects">Projects</Button>
<Button type="submit">Send</Button>
<ArrowButton direction="left" label="Previous project" data-gallery-previous />
<ArrowButton label="Next project" data-gallery-next />
```

- **Primary** (the default): preserves the existing gold fill, or the dark fill
  with `tone="dark"`. Hover shows white text and a white border on a transparent
  background.
- **Secondary**: preserves the existing outline and hover styles. Use
  `tone="dark"` for the dark outline on a light panel.
- **Arrows**: preserves the featured-project gallery's 44px controls and hover
  effect. `direction` defaults to `right`; `label` is required. The default tone
  is `dark`, with `tone="light"` available for dark panels.

`Button` renders an anchor when given `href`, and a native button otherwise.
Action buttons default to `type="button"`; submit controls must pass
`type="submit"`. Native attributes, IDs, `data-*` hooks and additional classes
are forwarded to the element. Keep section-specific layout styles in the
calling component. Plain inline links and controls such as menu toggles,
service selectors and carousel markers keep their own semantic styles.
