# Joseph Odari — Portfolio

A static, responsive personal software-engineering portfolio. The cinematic revision is built directly into the existing HTML/CSS/JavaScript site; there is no framework migration or build step.

## Run locally

```bash
python -m http.server 8000
```

Open `http://localhost:8000`.

## Identity and visual system

The original visual identity and five brand colours are preserved exactly:

| Token | Value |
|---|---|
| Cream | `#FFEDB7` |
| Ink | `#2B3A39` |
| Mint | `#4ABA94` |
| Terracotta | `#D0542D` |
| Clay | `#685B53` |

The design uses the existing Arial/system sans and monospace typography. It is an editorial personal portfolio: a cream opening frame, real portrait, quiet chapter markers, a mint-tinted project field, readable project records, and the original ink-and-cream contact close. It intentionally avoids a generic dark developer theme, excessive decorative panels, and unnecessary 3D ornament.

## Motion storyboard

1. **Opening frame:** existing GSAP timeline reveals the eyebrow, three staggered title lines, supporting copy, portrait, and scroll cue. A brief light sweep completes the entrance; the page is immediately usable.
2. **About:** existing ScrollTrigger chapter reveal introduces the personal background, portrait, proof strip, and notes. No content is hidden behind an intro or interaction.
3. **Project gallery:** projects retain their technical descriptions, status notes, links, tags, architecture paths, and filters. The lead card is visually emphasized; the remaining work is arranged as a consistent two-column editorial index on desktop and a single readable column on mobile.
4. **Notebook, Open Source, Toolkit and Education:** the same typography, fine rules, restrained hover response and reveal rhythm carry through these supporting chapters.
5. **Contact:** the original ink closing section remains the visual endpoint, with clear contact details and links.

## Animation architecture

- `script.js` is the single motion controller. It owns navigation, project filters, the hero GSAP timeline, ScrollTrigger chapter reveals, the lightweight canvas particle field, pointer parallax, and reduced-motion handling.
- `cinematic.css` is a focused visual layer over `styles.css`. It changes composition, type scale, section rhythm, project hierarchy, responsive layout and hover treatments while consuming the original palette tokens.
- Three.js is deliberately not loaded. The existing particle canvas and layered CSS atmosphere already provide the subtle spatial motion the page needs; a 3D object competing with the portrait did not improve the composition.
- The hero scene remains usable if GSAP/CDN loading fails because all content is present in HTML and the base CSS layout remains intact.
- `prefers-reduced-motion` disables the motion choreography and atmosphere while leaving the page content and controls available.

## Customization

Edit `window.JO_MOTION_CONFIG` near the top of `script.js`:

- `heroDuration`, `heroStagger`, `ease`
- `revealDuration`, `revealStagger`, `revealDistance`, `revealStart`
- `parallaxDistance`, `pointerTilt`, `pointerSmoothing`
- `atmosphereParticleCount`, `atmosphereParticleSpeed`, `atmosphereOpacity`
- `iconDriftDistance`, `iconDriftDuration`, `iconHoverScale`

Edit `cinematic.css` to adjust section spacing, type scale, card layout and responsive breakpoints. Keep the colour tokens in `styles.css` unchanged.

## Validation

JavaScript syntax, CSS brace balance, asset references, requested section IDs, project-name presence, and palette preservation are checked before review. A real interactive browser pass is still required for visual comparison at desktop/tablet/mobile sizes, keyboard walkthrough, console/network errors and runtime performance. The production Manus site is not changed by this branch; review the preview before merging or deploying.
