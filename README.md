# Joseph Odari — Portfolio

A static, responsive personal engineering portfolio. The redesign is implemented as an additive layer over the existing site so the existing content, identity, project records, and brand palette remain intact.

## Run locally

Serve the repository root as a static site. No build step is required. For example:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Visual system

The site retains the original palette exactly:

| Token | Value |
|---|---|
| Cream | `#FFEDB7` |
| Ink | `#2B3A39` |
| Mint | `#4ABA94` |
| Terracotta | `#D0542D` |
| Clay | `#685B53` |

The visual language is editorial and cinematic rather than a generic dark developer template: oversized staggered hero typography, layered radial atmosphere, a framed portrait, chapter rails, an ink-coloured project feature, architectural project cards, and a high-contrast contact finale.

## Motion storyboard

1. **Opening frame** — the existing GSAP timeline reveals the eyebrow, staggered title lines, supporting copy, portrait and scroll cue. A short light sweep closes the sequence; there is no loading gate.
2. **Chapter one / About** — the portrait and proof strip enter on scroll; the photo has a restrained depth shift. The biography and existing evidence remain readable without motion.
3. **Project sequence** — existing ScrollTrigger reveals introduce the project groups and cards. Architecture paths and technical notes remain native HTML. Pointer users get a small tilt and a local light response; touch users get the static, readable card.
4. **Notebook / Open source / Toolkit** — editorial note entries, open-source content and skill categories use the same stagger-and-reveal language. Technology marks drift gently only while their section is in view.
5. **Closing frame** — contact details arrive as a final chapter against the original ink surface. The fixed top rule tracks document progress.

## Animation architecture

- `script.js` owns the original navigation, project filtering, hero GSAP timeline, chapter reveals, particle canvas and motion preference handling.
- `cinematic.js` adds the scroll-progress rule, cursor parallax, project pointer lighting/tilt, active-section navigation state, selected GSAP chapter details, and the lazy-loaded Three.js hero composition.
- `cinematic.css` owns the full visual treatment and responsive layout overrides. It uses the existing CSS variables and palette.
- Three.js is requested only for fine-pointer desktop contexts, after the page becomes idle. Its architectural wireframe frame and orbit lines are paused when off-screen or when the document is hidden. WebGL or CDN failure hides the canvas while preserving the CSS atmosphere and portrait.
- Both layers respect `prefers-reduced-motion`. Reduced-motion users retain all content and navigation without the animated scene, pointer effects or scroll choreography.

## Customization

Edit the configuration near the top of `script.js` to tune the main reveal system:

- `heroDuration`, `heroStagger`, `ease`
- `revealDuration`, `revealStagger`, `revealDistance`, `revealStart`
- `parallaxDistance`, `pointerTilt`
- `atmosphereParticleCount`, `atmosphereParticleSpeed`, `atmosphereOpacity`

Edit `window.JO_CINEMA_CONFIG` near the top of `cinematic.js` to tune the additional layer:

- `threeEnabled`, `particleCount`, `particleSize`
- `autoRotate`, `pointerStrength`, `sceneOpacity`
- `projectTilt`, `cursorParallax`

The CSS timing curve and layout scale are centralized in `cinematic.css` as `--cinema-curve` and `--cinema-gutter`. Keep the palette tokens in `styles.css` unchanged to preserve the site's identity.

## Validation and review

The JavaScript syntax and structural HTML references are checked before review. A real browser QA pass is still required for visual comparison across desktop, tablet and mobile, keyboard navigation, reduced-motion behaviour, console errors, and runtime performance. The production site is not changed by this branch; review the preview before merging or deploying.
