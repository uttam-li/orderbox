---
version: 1
slug: 'src-features-box-model-box-model-page-tsx-410a1905'
primary_target: 'src/renderer/src/features/box-model/box-model-page.tsx'
related_targets: ['src/renderer/src/features/box-model/box-model-form.tsx']
---

# Box Model surface brief

Scope: new Box Model section (sidebar entry, create form, review state) from the `models` table.
Mode: Operate. Audience: the manufacturer entering a box specification once, then reusing it on orders.
Job: capture a complete, valid box model for a Company without ambiguity.
Constraints: Storybook-first review; no persistence until the company/model API exists; incumbent Orderbox tokens and primitives only.

## Direction contract

- **THESIS:** A specification sheet, not a settings form: six labelled sections in the order a box is defined (company, size, paper, rates, calculation, notes). Refuses the dense single-grid form where 20 fields blur together.
- **OWN-WORLD:** Incumbent cream/olive paper world; white card, hairline section rules, ink radio cards, one yellow action. Recognizable by section headings and unit suffixes.
- **STORY:** Operator picks the company, names the model, enters millimetres, paper and ply, prices it, chooses auto or manual calculation, adds notes, saves; review summary confirms grouped facts.
- **FIRST VIEWPORT:** Page header, then the form card opening on Company select and Model name; dimensions next. Primary action pinned in the card footer.
- **FORM:** Form-first page with all sections visible (user-pinned: "All sections visible (Recommended)"); seed: none (pinned), pinned by "my priority is show the form very clear and clean".
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
