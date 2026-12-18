# Doorway validation — 18 December 2026

## Reproducible fixed-pose measurements

Chromium 158 with ANGLE Vulkan SwiftShader (software rasterization), 240 × 520 portrait at DPR 1. The harness inserts a test-only method into temporary Vite builds, pauses the animation loop, and synchronously draws 13 exact camera poses, including 11 portal poses (forward and reverse). It counts actual WebGL draw calls, triangles, compileShader, linkProgram and bufferSubData calls. It times draw() plus gl.finish(); because the software renderer can still defer work until readback, these are **draw/synchronization API durations, not presented-frame or hardware-GPU timings**. The 95th percentile of 11 samples is the maximum. No hardware GPU, physical phone or real Safari was tested.

| Build | Door p95 (ms) | Mean draw calls | Mean submitted tris | Shader compiles | Program links |
|---|---:|---:|---:|---:|---:|
| Before changes, 3d8d467 | 4258.1 | 194.8 | 1,363,932 | 82 | 41 |
| Requested checkpoint, 3f032937 | 5704.9 | 218.6 | 1,623,489 | 82 | 41 |
| First revised screen prewarm, 8307288 | 20.5 | 196.7 | 1,410,097 | 0 | 0 |
| Final revised activation | 26.7 | 183.3 | 1,274,602 | 0 | 0 |

The early courtyard/pavilion activation was a measured regression: at u=.215 the requested checkpoint submitted 2,091,390 triangles and 208 draws vs baseline 1,409,042 and 151. The first prewarm revision reduced that particular cost, but at u=.245 still submitted 2,108,402 triangles and 267 draws vs baseline 1,423,862 and 154. The final revision restores the original activation thresholds (.25 courtyard, .33 distant pavilion), and matches baseline at both exact poses; it also defers reflection activation until after the critical window. The shader variant warmup remains active at all visibility transitions. Final average submitted triangles are ~21.5% lower than the checkpoint.

All four fixed-pose runs reported no page/console errors; expected shader work has moved into startup rather than the door. The full-speed software-rendered scroll run on the old baseline (390 × 844) was too slow for meaningful FPS statistics: only 3, 2 and 2 intervals per forward/reverse/forward run, worst 3.85, 5.38 and 7.55 seconds respectively. The final production scroll run yielded 0, 1 and 1 retained intervals (reverse 5066.4 ms; forward 5049.9 ms). It detected no shader compiles or program links in the measured intervals, kept a 390 × 844 buffer, and reported no errors. The software renderer is too slow for statistically meaningful presented-frame p95, and the 60 FPS / 30 FPS acceptance gate remains unverified. These are not representative mobile performance numbers.

## Visual checks

Both first-revision and final-revision contact sheets contain seven actual canvas captures. The final run repeated zero compile/link events, with identical average draw/triangle counts and draw/sync p95 25.8 ms. The lotus tank at .55 and .59 showed the pavilion's reflected geometry changing consistently with camera position. This doesn't establish temporal reflection fidelity during fast scrolling, nor does it establish perceptual smoothness of 30 Hz particles on a 60 Hz phone. The particle test verifies the simulation interval, actual first launch after prewarm, and partial buffer updates. Five automated tests, typecheck/build and lint (warnings/information only) passed. The production branch was not deployed.

## Reproduce

Install Python Playwright and use a local Chromium. With baseline/checkpoint worktrees alongside this checkout and npm dependencies available, run `python profile-build.py ../baseline=baseline-pose ../checkpoint=checkpoint-pose .=final-pose`. Each test-only build restores scene.ts on completion. Then run `python doorway-profile.py ../baseline-pose/dist/index.html ../checkpoint-pose/dist/index.html ../final-pose/dist/index.html --poses --no-images --chrome /path/to/chromium`. Omit --no-images to capture canvases (readback may be very slow on software). The normal production build has no test-only doorwayPose method.

## Asset candidate

The independently generated heritage pillar is not incorporated into the measured scene. See assets/ASSET-MANIFEST.md and the Cycles preview. No paid services were used.
