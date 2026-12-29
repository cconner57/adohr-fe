# A Dream of Home Rescue (`ADOHR-FE`) Design Guide

Brief-first, human-crafted visual system for the public rescue storefront (`adohr.org`).

## Core Palette

- **`--color-primary` (`Dusty Grape #6457A6`)**: Signature regal purple section ground (`Mission`, `Success Stories`, page heroes)
- **`--color-secondary` (`Light Sea Green #00A9A5`)**: Primary CTAs, adoption actions, and italic accents on light surfaces
- **`--color-tertiary` (`Wisteria Blue #9DACFF`)**: Soft lavender tags and subtle event band tints
- **`--color-warning` (`Electric Aqua #64E9EE`)**: High-contrast eyebrow, highlight, and link color on Dusty Grape purple sections
- **`--text-primary` / `--text-inverse`**: Crisp obsidian ink over white/tint surfaces; warm white over `--color-primary` purple

## Section Cadence

1. **Hero & Adoption Spotlight**: Crisp `--text-inverse` ground, pet photography first.
2. **Events Band (`.events-band`)**: Soft Wisteria/Dusty Grape tint gradient bordered top/bottom.
3. **Mission & Success Stories**: Deep Dusty Grape (`var(--color-primary)`) with `var(--text-inverse)` headings, `var(--color-warning)` eyebrows/links, and crisp `var(--text-inverse)` card containers.
4. **Impact & Ways to Help**: Clean `--text-inverse` backdrop separating stats from action banners.

## Progressive CSS Enhancement Rules

- Decorative native CSS `random()` effects (such as subtle polaroid tilt on `.story-card` or celebratory particles) MUST:
  - Be gated inside `@supports (rotate: random(-1deg, 1deg))` (or explicit `@supports`)
  - Respect `@media (prefers-reduced-motion: no-preference)`
  - Never break readable alignment, hitboxes, or mobile overflow (`:hover` / `:focus-within` settles cards cleanly to `0deg`)
