---
version: 1
slug: "src-renderer-src-features-notes-notespage-tsx"
primary_target: "src/renderer/src/features/notes/NotesPage.tsx"
related_targets: []
---

# Notes page - surface brief

- Scope: the notes page (`src/renderer/src/features/notes/NotesPage.tsx`) plus global Tailwind tokens and the shadcn primitives it uses.
- Mode: operate (desktop app screen).
- Audience: a developer using the app on a desktop, indoors, in a normal work setting.
- Job: read existing notes, add a note, understand state at a glance.
- Proof: the real notes list and the real compose form; no invented claims.
- Constraints: functionality, IPC, database and tests stay untouched; no PostHog mascot or brand marks; IBM Plex Sans is the world's type voice.
- Open decisions: none - the user pinned the visual world in the supplied reference document.

## Direction contract

- THESIS: A working notes screen that reads like a well-kept engineering sketchbook: warm cream sheet, olive ink, a single yellow action; it refuses the somber dark-tech default of developer tools.
- OWN-WORLD: Cream canvas, white flat cards on 1px olive hairlines, IBM Plex Sans at 400/600/700/800, deep olive ink over softer body olive, one yellow-orange primary, pastel tint callouts for state, 6px radii, no shadows.
- STORY: The visitor instantly sees their notes, knows where to add one, and sees every state (loading, empty, error) spoken in the same calm visual vocabulary.
- FIRST VIEWPORT: A single centered column on cream: "Notes" as a bold display heading, the compose card with two hairline inputs and one yellow "Add note" button, then the stacked doc-cards of existing notes; nothing else competes.
- FORM: brief-pinned by the user's reference document (PostHog design analysis); seed:0d3030ab368ac1b6 was rolled but superseded by the pinned brief.
- FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
