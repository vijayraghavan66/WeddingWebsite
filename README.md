# Thirunaal — cinematic family wedding invitation

Original creative project for Aakash and Kavya's February 2027 wedding invitation. It is an original interpretation of the supplied printed invite, not a recreation of another creator's site or assets.

## Product goal
Build a genuinely interactive, visually extraordinary South Indian wedding invitation, hosted as a static GitHub Pages project. Make a downloadable standalone HTML preview as well. The experience should feel like a thoughtfully directed short film that the guest can explore. Prioritize actual visual quality, emotion, usability, and performance over feature counts.

The couple, family, ceremony, and venue details in `content.ts` are transcribed from the invitation provided for this project. The hanging gallery photos are illustrative samples; replace them with couple-approved photographs before sharing. This repository is public. Do not commit credentials, guest replies, other private photos, or API keys. Use only original assets or properly licensed assets with attribution. No paid services.

## Art direction
- Original setting: an elegant heritage courtyard at blue hour, carved timber doorway, jasmine and silk textiles, warm brass lights, calm water and a lotus garden, followed by a sunlit mandapam. Not the reference creator's temple tour, layout, couple, or assets.
- Art-directed compositions, physical lighting cues, layered depth, restrained champagne/ivory/jasmine/terracotta palette with deep indigo shadows. Filmic color grading, subtle bloom, realistic materials, graceful camera motion.
- Elegant typography, short meaningful copy, optional Tamil/English, high contrast. No generic dashboard-like panels, unnecessary badges, neon sci-fi effects, excessive glassmorphism, or repetitive card grids.
- Use a cohesive original visual language throughout. If asset generation or Blender is available, create original optimized assets. Otherwise build convincing original geometry/procedural materials and document limitations instead of claiming photorealism.

## Story and interactions
1. Arrival: a carved double door opens upon explicit click/tap, revealing the placeholder names.
2. Memories: glide through the courtyard toward a lotus pond, with a curated photo narrative and optional accessible gallery.
3. Celebrations: graceful transitions to the mandapam; real interactive event schedule, family credits, wedding date and venue details.
4. Invitation: clear directions link (disabled or marked sample until a real venue is provided), add-to-calendar export, share/copy invite.
5. Blessings: guests can light an animated floating lamp and write a blessing. Without a backend, store only locally and explicitly label that behavior; no fake shared guestbook, no fake RSVPs. Provide an optional documented backend interface, not mandatory.
6. Optional original/licensed ambient audio: mute by default, accessible sound toggle, no forced playback.
7. Skip cinematic journey and view invitation details directly. Keyboard, touch and screen reader support; reduced motion and static fallback.

## Technical architecture
- TypeScript, Vite, Three.js, GSAP or equivalent; use local assets, pinned dependencies and a clean architecture.
- Real scene geometry, dynamic lighting, camera path, input, and optimized particle effects. No entire site as a video, flat screenshot or mere CSS simulation.
- Use GLTF/GLB where appropriate, compressed textures, lazy loading and quality tiers. Avoid overdraw, excessive shadow maps, shader compilation stalls and giant downloads. Aim for smooth interaction on a midrange Android phone, with a lower-quality fallback.
- Separate editable invitation content from presentation. Include static, accessible semantic details and no backend dependency to view the invitation.
- Build Vite with repository subpath handling for /WeddingWebsite/. Add a GitHub Actions Pages build/deploy workflow and instructions for enabling Pages, but don't publish actual personal content.
- Provide a downloadable HTML prototype with inline resources where practical. The full production build may remain multi-file; document differences and any offline limitations. Package the built site as ZIP and document how to preview locally.
- Respect browsers' autoplay, accessibility, reduced-motion, and WebGL limitations. No mandatory external CDNs.

## Verification and deliverables
- Build the working site, not just a design plan. Use iterative implementation, screenshots, and real browser testing. Review key compositions at 1440x900 and 390x844; use screenshots to fix readability, alignment, cropping, jank and visual defects.
- Test navigation, door opening, gallery, event details, calendar, copy/share, blessings, mute, reduced motion, keyboard/focus order, no-WebGL fallback, and the GitHub Pages subpath.
- Run typecheck, lint, unit tests, production build, browser smoke tests and measure loading/performance where possible. Report observed results versus unverified targets.
- Include README with setup, preview, architecture, customization, asset sources/licenses, known limitations and Pages deployment. No secrets or private data.
- Commit on a feature branch and deliver a PR for review. Never force push or claim deployment unless verified. Do not enable public publication of actual family details without permission.


## Running this implementation

Use Node 24 and npm. Run `npm ci`, then `npm run dev`. `npm run build` writes a compact `dist/index.html` with JavaScript and CSS inlined; the GLB, gallery images and fonts remain separate hashed assets in `dist/assets/` for caching and progressive network loading. Serve the full `dist/` directory over HTTP rather than opening the HTML with `file://`. Keep NOTICES.txt with redistributed copies. File URLs have browser-specific storage and clipboard restrictions and sharing omits local paths. JavaScript is required.

For browser checks install Python Playwright and Chromium or set CHROME to the executable. Run `python smoke.py` after building. Screenshots go to ../royal. The test covers reduced-motion chapter poses at 1440×900 , 390×844 and 360×740, then a no-WebGL device at 320×568.

## Experience and customization

Scroll, swipe or use the left and right arrows to follow the camera. Escape jumps to the invitation. The footer advances one scene. Open Our story for the optional memories. Enable sound for a synthesized drone. Select an event before exporting or sharing. Dates use Indian Standard Time. Edit the bilingual copy, parent names, venue search link, and two ceremony entries in `content.ts` (reception followed by muhurtham). Use plain trusted text only. Update the document title and description in `index.html` if needed. Replace the three sample photos and their captions before sharing a personalized gallery.

main.ts owns accessible HTML, audio and chapter state. The latest nonempty wish replaces thirunaal-wish in localStorage on this browser. No network submission. A future opt-in service could accept POST /blessings with JSON {message, consent:true}, validate length and consent, rate limit and return 201 only after storage. Obtain approval before connecting it.

scene.ts handles GSAP camera paths, modeled hinged doors, petals, flame and animation budget. court.ts batches procedural pillars, torus trim, lamps, flowers and garlands, with a rippled planar reflection. This is a directed path through a modeled foreground. The architecture and door ornaments are geometry. Generated still art is limited to the optional memories. The fallback uses WebGL captures. No scan assets or third-party photography. The WebGL temple uses modeled gopurams, a stepped tank, a procedural sky and a raised wedding stage. Devices without WebGL show one rendered view per chapter. No collision simulation. Low frame rates can reduce render resolution. Reduced motion uses still poses. Without WebGL the invitation uses still art and textual confirmation. Test on target phones before release.

Three.js (MIT), Cormorant Garamond and Noto Serif Tamil (OFL) notices are in NOTICES.txt. GSAP uses its standard license at https://gsap.com/standard-license/ . Artwork generated for this project. Original Web Audio synthesis.

## Blender pavilion

Open `assets/thirunaal-courtyard-vfx.blend` in Blender 5.3 or later to inspect and edit the full approach: a tiered gopuram with modeled niche figures, yali reliefs, weathered painted masonry, granite paving, silk awnings, a brocade aisle, brass lamps, and a detailed wedding mandapam with carved seats and a kolam carpet. `blender/create_pavilion.py` rebuilds the Blender file, the optimized `assets/ceremony-pavilion.glb` used by the website, and `assets/courtyard-hero.png`. The project uses original generated stone, rosewood, and silk textures packed into the blend file and GLB, plus CC BY 4.0 scans credited in `assets/external-models/CREDITS.md`. Run the script from the repository root with Blender's Python: `blender --background --python blender/create_pavilion.py`.

The site loads the pavilion as a material-batched GLB. The GitHub Pages build inlines the JavaScript and CSS but keeps the pavilion GLB and gallery images as separate files so the page itself stays small and browsers can cache and load the assets independently. The wider gopuram approach remains in the Blender scene while the existing Three.js temple route supplies the animated walk-in. The composition draws on South Indian Dravidian and Vijayanagara mandapa features, including yali pillars and brick-and-lime gopuram construction. It is an original stylized interpretation rather than a measured reconstruction of a particular temple. Reference study: [UNESCO World Heritage Centre, Group of Monuments at Hampi](https://whc.unesco.org/en/list/241/) and [Wikimedia Commons, Yali pillars at Bhoganandishvara](https://commons.wikimedia.org/wiki/File:Yali_pillars1_at_Bhoganandishvara_group_of_temples_in_Chikkaballapur_district.jpg).

## Deployment

GitHub Pages publishes the `gh-pages` branch from its root. The workflow builds the static site on each push to `feature/thirunaal`, copies the full `dist/` output and notices to that branch, then publishes it. In repository Settings → Pages, set the source to “Deploy from a branch”, choose `gh-pages` and `/ (root)`. The site URL is `https://vijayraghavan66.github.io/WeddingWebsite/`. This is a public site; keep invitation names, dates, addresses, photos and guest information as fictional placeholders until approved.

### Golden evening

temple.ts builds an original stylized Tamil temple complex. ornament.ts models the door relief and platform flowers. finish.ts generates tileable stone grain and bump textures. atmosphere.ts animates silk, floating lamps, motes, birds and bells. Rebuild the checked-in cast bell mesh with `blender -b -t 2 -P bell.py` from this directory using Blender 4.3.2.

The default matches device pixel density up to the UHD budget. Tap 4K or append ?quality=4k for a 3840-pixel long edge with a cap of 8,294,400 pixels and device WebGL limits. A 16:9 screen uses 3840 × 2160, a 9:16 phone uses 2160 × 3840, and taller screens preserve their aspect ratio. The monitor or phone still displays only its own physical pixels. 4K uses more memory and battery. Turn it off for smoother scrolling. Run python sharp.py after building with Playwright Chromium installed to test resolution changes. Frame rate depends on GPU, viewport and browser. The renderer uses a static sun shadow map and real-time fill lighting. Performance on physical devices and 60 FPS at 4K are unverified.

### Royal procession

royal.ts models the scalloped ceremonial arch, silk side panels, lamps, parasols, processional route and throne canopy. The portrait route opens at the outer arch facing the gopuram. CSS accounts for safe areas, narrow screens and the mobile browser toolbar. The main route uses native vertical scrolling and supports touch. Optional story imagery remains behind Our story.

The pose0.webp through pose8.webp files are static renders for browsers without WebGL. To refresh these after scene changes, build, run `python fallback.py` with Pillow and Playwright installed, then build again. Keep the shipped poses for the first build.

### Processional walk

The approach now stays near eye level. The lotus relief meshes in relief.ts use sculpted radial profiles and vertex shading. The entrance light uses a static shadow map. shower.ts controls twelve groups of instanced petals. Forward movement triggers staggered throws with gravity, lateral drift, spin and a rest pose. Reduced motion shows settled petals. Devices without WebGL see the corresponding stills. This is a stylized interpretation of temple architecture, with no claim of archaeological accuracy.

The opening preloads the temple model, sample photographs and page fonts before revealing the fully rendered courtyard through a warm cinematic curtain. Reduced-motion users skip the animated handoff. In the Hall of Pillars, eight fictional AI-generated wedding prints hang in pairs from four flower-garland spans. They are already in place as the entrance opens, then sway softly with a little extra movement as the camera passes; each pair leaves behind the viewer before the mandapam. The eight prints currently use three sample photographs. Replace `assets/photos/sample-story-01.webp` through `sample-story-03.webp` and the sample captions in `content.ts` with approved couple photographs before sharing a personalized invitation. The repository is public.

### Invitation scroll and floral details

At the invitation chapter, the DOM invitation unfurls between two rollers. The animation runs once on entry. Changing events or language keeps the sheet open. Reduced motion opens it immediately. Paper text and controls remain accessible when WebGL is unavailable. The garlands use instanced petal geometry from blossom.ts. The distant tower has a separate sculpted facade, fluted crest and projecting niches. The design is fictional and stylized.

### Scrolling and performance

The outer document stays fixed. The internal journey uses native momentum scrolling, a sticky viewport, and a single damped camera target. Use swipe, mouse wheel, chapter buttons, arrows, Page Up/Down, Home or End. Pinch zoom remains available. Reduced motion uses chapter stops. Render resolution remains independent of frame time.

Run python input.py for isolated input and scroll containment checks, and python motion.py dist/index.html for the WebGL benchmark. Set CHROME to override the Playwright browser path. The benchmark prints chapter, mean frame interval in ms over six requestAnimationFrame intervals, approximate draw calls and triangle submissions per interval including shadow and reflection passes. These are short software-renderer samples and are not predictions of phone FPS. The geometry changes retain detailed near carvings and use a lower tessellation for the distant tower, plus instanced hardware and small trim. The pond reuses a reflection for up to 180 ms when stationary while ripples continue.

### Doorway transition

Before enabling the journey, the renderer compiles the normal and reflection-target materials, populates the static shadow maps with the full architecture in a 16×16 offscreen render, and then draws the opening view. This increases startup work to avoid compiling materials and updating the courtyard's static shadow map during entry. The loading screen describes that preparation. Reflector renders are capped to about 9.5 updates per second while moving, and can be reused for 300 ms when stationary; ripples still run continuously. During movement this can cause subtle lag in dynamic reflected objects. The canvas dimensions are unchanged by frame speed. Resize events are coalesced.

The doors begin opening before the camera moves through the threshold. wood.ts generates teak grain and bump maps and a small procedural sunset radiance probe for specular brass highlights. This remains a stylized temple with real-time lighting.

Run `python doorbench.py dist/index.html` for the reduced-motion chapter transition probe and add `--motion` for moving-camera checks. Columns are scroll fraction, sampled transition interval (ms), draw calls, compileShader calls and linkProgram calls. In the 390 × 844 software-rendered chapter probe, the former first threshold/courtyard transitions linked 5 and 21 programs respectively. The updated test recorded zero at each. Wall time depends on the renderer and concurrent test workload; physical phone FPS is unverified.

### Blueprint reveal and temple tank

The loading screen draws an original architectural elevation and exposes a progress bar with weighted setup milestones (not download-byte percentages). The renderer compiles shaders and initializes lighting before the live scene is shown; the drawing lifts away in a 1.1-second wipe, skipped with reduced motion. The elevation is a schematic SVG, not a 3D reconstruction or morph.

The tank now uses a projected planar reflection, world-space directional wave slopes, angle-dependent Fresnel reflectance, a tinted absorption approximation and softly sampled highlights. The reflection is refreshed as the camera moves rather than on a fixed timer, and may be reused for up to 180 ms when nearly stationary. The previous doorway reflection interval is superseded. This is a real-time approximation, not a fluid simulation or ray-traced water. Run `python blueprint.py` for the mobile loader and pond screenshot check.
