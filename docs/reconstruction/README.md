# Heritage reconstruction: phase 1 verification

Checkpoint: `f55bcf6`. Implementation `e27948fc`; quantized-geometry regression test and notices `16458384`.
The source models, editable Blender workshop and Cycles previews are in `assets/reconstruction/`. Licensing and reproduction are in `assets/ASSET-MANIFEST.md`.

## Matched doorway pose test

Chromium ANGLE SwiftShader (software Vulkan), 240 × 520 mobile viewport, device scale 1, prewarmed exact camera poses including reverse crossings. This is synchronous draw submission/finish timing, not a display frame interval or physical GPU benchmark. Readback timing is separately recorded and often takes seconds on this software renderer.

| Metric | f55bcf6 | Reconstruction first pass | Repeated pass |
|---|---:|---:|---:|
| Comparable poses | 11 | 11 | 11 |
| Mean submitted triangles | 1,274,602 | 769,769 | 769,769 |
| Mean GL draw calls | 183.27 | 163.45 | 163.45 |
| Pose p95 (ms) | 26.7 | 9.3 | 36.7 |
| Mean pose time (ms) | 8.32 | 6.94 | 9.73 |
| Shader compile / link | 0 / 0 | 0 / 0 | 0 / 0 |
| WebGL / JS errors reported | 0 | 0 | 0 |

The stable geometry/draw reduction is measurable; timing results are noisy, so no guaranteed p95 improvement is claimed. Drawing-buffer dimensions remain constant. The actual journey captures include the doorway, courtyard, story, water and mandapam. The first pass contact sheet represents the rendered 3D canvas, not invitation DOM overlays. The tower base seam was identified in those captures and a later cornice adjustment is a separate visual iteration.

Build/typecheck passed, automated tests passed (7 including a regression for integer quantized transforms). Lint completed with pre-existing and new non-blocking diagnostics. The animated doorway and water use the existing optimized timing/reflection policies. No actual GPU, phone, Safari, continuous-scroll FPS or whole-scene baked illumination has been certified. No production deployment.

## Correction and mobile acceptance

The final cornice overlap conceals the visible gap at the bottom of the extracted tower crown. Final 11-pose benchmark: 769,865 submitted triangles on average, 163.45 draw calls, 10.1 ms p95 synchronous pose timing, 6.65 ms mean, zero shader compile/link events and zero reported console errors. The 14 captured camera views are presented in `final-journey.jpg`, with raw metrics in `final-poses.json`. Comparisons above remain separate, since different runs are subject to cloud load.

Production mobile fallback smoke checks at 390 × 844 and 320 × 568 (Chromium emulation, reduced motion and deliberately unavailable WebGL) passed all eight chapters, no horizontal overflow, photograph gallery next/close, English/Tamil switch, calendar file download, sharing button invocation, local blessing storage, return-to-entrance and skip controls, and sound toggle. The gallery button was restored in the hall-of-pillars chapter because the previous version depended on a WebGL click target. Actual sharing to a third party was not tested. Screenshots and JSON are committed beside this report. Physical devices and fully animated scroll cadence remain unverified.
