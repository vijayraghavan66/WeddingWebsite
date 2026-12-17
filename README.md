# Thirunaal — cinematic family wedding invitation

Original creative project, inspired by the ambition of immersive Three.js wedding experiences, not a recreation of another creator's site or assets.

## Product goal
Build a genuinely interactive, visually extraordinary South Indian wedding invitation, hosted as a static GitHub Pages project. Make a downloadable standalone HTML preview as well. The experience should feel like a thoughtfully directed short film that the guest can explore. Prioritize actual visual quality, emotion, usability, and performance over feature counts.

All bride/groom names, dates, family details, locations, and photos are placeholders until the family provides and explicitly approves publication. This repository is public. Do not commit real personal information, credentials, guest replies, private photos, or API keys. Use only original assets or properly licensed assets with attribution. No paid services.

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
