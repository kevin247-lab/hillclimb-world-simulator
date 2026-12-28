# Hillclimb World Simulator — directives du projet

For any game-development task, load the `router` skill first and follow the skill it points to.
The repository vendors a selected subset of Awesome GameDev Agent Skills. If the
router's choice is not installed, use the relevant available discipline and local
Babylon.js APIs; do not silently switch engines or run third-party scripts without review.

## Target
Original, photorealistic browser-based 3D motorcycle hillclimb simulator for Windows PC.
Babylon.js 9, TypeScript, Vite, WebGPU with WebGL 2 fallback. 1080p / 60 FPS on
RTX 3050 Laptop is a measured target, not a delivered performance claim.
Priority is simulation realism and visual fidelity; keyboard AZERTY/QWERTY and controller.

## Milestones
- V0.1: original training course, interactive bike proxy, basic handling, distance, timer, replay, browser build.
- V0.2: Arette 1:1, import authoritative licensed height and orthophoto sources with coordinate and scale checks.
- V0.3: user-supplied prototype #247 GSX-R 1000 K2, detailed original 3D assets, articulated rider.
- V0.4: implement validated two-wheel dynamics, suspension contacts, Havok collision integration, traction, powertrain.
- V0.5: high fidelity PBR scans/materials, vegetation, atmosphere, scanned/authorized geometry, detailed paddock.
- V0.6: terrain deformation, tire tracks, dirt spray, audio, competition.
- V1.0: tested playable build targeting the user's GPU.

## Rules
Keep build working and tests deterministic; add tests before regressions; no hidden external
dependencies at runtime. Use authorized assets; record source, license and credit.
Never claim that placeholder art is photorealistic or that approximate physics is validated.
Do not claim real Arette without actual georeferenced data and review. For every milestone
report what is implemented, what was tested, and pending work. Avoid breaking existing
controls, saves, user work. Keep browser errors and performance measurements visible.
Use normal keyboard/controller input during playtests. Prefer PRs and reversible commits.

## Mandatory production brief and acceptance gates
Read [docs/MASTER_BRIEF.md](docs/MASTER_BRIEF.md) before planning or implementing a milestone.
The brief supersedes the older draft roadmap where scope conflicts. Prioritize a verified
non-black rendered frame before extra features. Use WebGL 2 as stable default with testable
fallbacks. For every version run the build, deterministic tests, browser interaction and
check actual pixels/screenshots, not only the HUD. Do not label prototypes AAA or physically
validated. Target the user's feedback and the exact motorcycle/track data where available.
