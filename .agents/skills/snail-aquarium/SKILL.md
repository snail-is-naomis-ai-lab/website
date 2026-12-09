---
name: snail-aquarium
description: Edit or review the SNAIL-AI lab website. Use for its Three.js ocean, mollusc navigation, People portraits, typography and page layout, hidden quiz, and static build.
---

# SNAIL-AI aquarium website

Start with `src/site/` for page copy, styles, and published assets. The Three.js code lives in `src/ocean/`, `src/navigation/`, `src/specimens/`, `src/people/`, and `src/quiz/`. The existing models are built procedurally, with shared specimen geometry and motion in `src/specimens/`.

## Layout and type

- Use Young Serif for titles, section headings, and names. Use Source Sans 3 for body text, roles, and navigation labels. Both font families are served from local assets.
- Use the deep-water and teal palette in `src/site/assets/styles/aquarium.css`, with warm off-white text and seafoam accents. Give the marine artwork room and use visible copy for content and navigation.
- About, Blog, People, Publications, and the quiz share a centered, responsive content column. Its current desktop maximum is 54 rem, with narrower paragraph lines. Within People, the title, group photo, section headings, and cards all start on the same left edge.
- Put SNAIL-AI at the upper left of the masthead. On content pages, the upper right has small, stationary illustrations for About, Blog, People, and Publications. The home page has four slowly rotating links along the bottom, each with its own hover response.
- Spell **mollusc** and **molluscs** throughout the site. Introduce the lab as SNAIL in the About copy, with links to Prof. Naomi Saphra, Boston University, and the Faculty of Computing and Data Sciences. Use the visible label **Blog** for the squid navigation.

## Ocean and navigation

- Open on an underwater world across the viewport, with a visible water surface, a sandy floor, and rising bubbles. Reuse the softly stylized specimen models in the ocean, People gallery, and fishbowl. Give each species recognizable shapes and plausible movement. Check octopus limbs for clipping as it crawls.
- Use the seabed for the common octopus and cone snail, the sponge for the sea bunny, and the algal frond for the leaf sheep. The dumbo octopus, lantern squid, and chambered nautilus swim through separate water paths. The blue dragon drifts upside down at the water surface.
- Keep camera zoom on the home page. Use wheel, pinch, and keyboard input on the canvas. Keep the visible interface focused on the scene and its four page links. Verify that zooming back out and recentering after a downward drag brings the water surface and blue dragon back into view. Keep visible space between the navigation objects and the animals and preserve reduced-motion support.

| Page | Home object and response |
| --- | --- |
| About | A snail retracts into its shell on hover or focus. |
| Blog | A longfin squid, ink bottle, and quill. The squid releases an ink cloud on hover or focus. The lantern squid remains the distinct specimen paired with Nishkal. |
| People | A rotating fishbowl with eight marine specimens tilts gently and ripples on hover or focus. The header icon shows the same bowl. |
| Publications | A closed oyster opens on hover or focus to reveal its pearl. |

The hermit crab is the discoverable entrance to the mollusc quiz. It patrols the greenish rock on the middle left and emerges from its shell on interaction. Keep the crab as the only site navigation to the quiz and preserve the quiz's `noindex` tag.

## Publications

- Use a compact list ordered newest first, with each linked title and its year and venue above the authors. Verify author order and venue against the paper or proceedings. Use a proceedings link when available and an author-provided paper link otherwise.

## People

- Start with the unlabelled group photo at `src/site/assets/images/people/snail-group-cropped.jpg`. Show one person per row, with a turnable 3D figure beside their specimen. Preserve the canvas inside each card and the shared WebGL renderer in `src/people/people.js`. Paint the first pair and any visible cards during startup. Prepare the other cards as they approach the viewport. Keep keyboard and drag rotation available, with instructions available to assistive technology.
- Use original, simple vinyl-toy proportions. Give the figures rounded rectangular heads and solid black eyes. Let hairstyles, facial hair, outfits, and clear spectacles from the photo references carry the likeness. Keep faces mouthless and eyes visible.
- Use the university and designation for People role labels. Check `src/site/people.html` for the roster and `src/people/person-looks.js` for the current looks.

| Group and person | Specimen | Portrait cues |
| --- | --- | --- |
| PI · Naomi Saphra · BU Assistant Professor | Common octopus | Wavy bob, spectacles, dark knit top |
| Advisee · Nishkal Hundia · BU PhD Student | Lantern squid | Curls, dark rectangular spectacles, full beard connected to his mustache, deep blue tee |
| Advisee · Yan Lashchev · BU PhD Student | Dumbo octopus | Cropped hair, charcoal rugby shirt with pointed cream collar |
| Rotation Student · Anush Kini · BU PhD Student | Blue dragon nudibranch | Standing pose, tight curls, chevron mustache and light stubble, long-sleeve pale blue dress shirt, charcoal trousers, brown shoes and crossbody bag |
| Rotation Student · Matt Shumway · BU PhD Student | Chambered nautilus | Swept short hair, navy button-up over a white tee |
| Rotation Student · Yuqi Tu · BU PhD Student | Sea bunny | Straw sunhat, round wire spectacles, ivory blouse, hair over one shoulder |
| Visiting Student · Michelle Li · UC Berkeley PhD Student | Leaf sheep | Pulled-back hair, dusty blue tee, dark crossbody bag |
| Visiting Student · Felicia Körner · LMU Munich PhD Student | Cone snail | Side-parted hair tucked behind the ears, double silver hoops, gray fleece |
| Friend of the Lab · Jennifer Lu · MIT PhD Student | `C. elegans` | Center-parted waves, dark cardigan over pale blue, small pendant |

## Build and check

- Use `npm ci` and `npm run build` to produce `dist/`. Edit the source files. Use relative links and asset paths that work both under a GitHub Pages repository path and at a custom domain.
- Check the pages at desktop and mobile sizes. For People edits, check the opening view before scrolling and rotate a model. For ocean edits, check the waterline recovery, all four navigation reactions, and the crab entrance.
- The first GitHub push is subject to owner review and explicit approval.
