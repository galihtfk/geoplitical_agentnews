# GeoPulse — Master Design System (`MASTER.md`)

**Archetype:** *Quiet Luxury Obsidian SaaS & Analytical Intelligence Workspace*  
**Methodology:** Grounded in `anti-slop-design` (Visual DNA Extraction, 1-to-3 UX Hierarchy, 8-State Interactive Primitives, and 7-Axis Quality Gate).

---

## 1. Visual DNA & Aesthetic Direction

1. **Deep Matte Obsidian Surfaces:** Pure neutral obsidian canvas (`#09090B`) paired with elevated matte dark cards (`#121216`) and nested inner rows/tiles (`#17171C`) framed by crisp `1px` translucent hairlines (`rgba(255,255,255,0.07)`). Zero decorative grid backgrounds or purple/indigo radial glow blobs.
2. **Modern Geometric Typography (2-Font Discipline):** Clean sentence-case hierarchy set in **`Plus Jakarta Sans`** with `tabular-nums` on all KPI figures, deltas, and timestamps, paired with **`IBM Plex Mono`** strictly for SQL identifiers, JSONB payloads, and keyboard shortcuts (`⌘K`).
3. **Nested Bento Micro-Geometry:** Strict adherence to $R_{\text{inner}} = R_{\text{outer}} - P$ (`16px` outer bento cards $\rightarrow$ `12px` inner account/actor rows $\rightarrow$ `10px` buttons/inputs $\rightarrow$ full pill status chips).

---

## 2. Foundation Tokens

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#09090B` | Main application canvas |
| `--bg-sidebar` | `#0C0C0F` | Collapsible navigation rail (`248px` / `72px`) |
| `--bg-surface` | `#121216` | Primary bento cards & dispatch containers |
| `--bg-surface-inner` | `#17171C` | Nested rows, mini-actor tiles, & secondary buttons |
| `--border-subtle` | `rgba(255,255,255,0.07)` | `1px` hairline card containment |
| `--text-primary` | `#F4F4F5` | Primary headings, figures, and active labels |
| `--text-secondary` | `#A1A1AA` | Summaries, secondary descriptions, inactive tabs |
| `--text-muted` | `#71717A` | Timestamps, muted captions, watermarks |
| `--accent-primary` | `#F4F4F5` | High-contrast primary CTA (`#09090B` foreground) |
| `--signal-positive` | `#34D399` | Cooperative polarity / `LOW` risk / online status |
| `--signal-caution` | `#FBBF24` | `HIGH` escalation / `PENDING` queue |
| `--signal-critical` | `#F87171` | `CRITICAL` escalation / `NEGATIVE` polarity / errors |
| `--signal-info` | `#60A5FA` | `MEDIUM` risk / informational tags |
