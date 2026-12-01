# Sources and third-party components

- App: Kotlin, SpatialUI Compose and PICO Spatial SDK BOM 6.2.8. SDK/runtime dependencies are resolved from their official Maven repositories; the SDK itself is not redistributed as source. Their respective terms and licenses apply.
- AndroidX and Gradle build dependencies retain their respective licenses. The Gradle wrapper is included for reproducible builds.
- Models and UI artwork were authored for this project with procedural geometry, original SVG/vector designs and the approved app identity. Tools: Three.js (MIT), Rapier JavaScript compatibility package (Apache-2.0), and resvg (MPL-2.0) through @resvg/resvg-js. Tool versions are recorded in `production/tools/package-lock.json`.
- The optional asset preview vendors Three.js; its MIT license is retained in `production/preview/vendor/three/LICENSE`.
- Speech scripts are project-authored; audio was synthesized with Microsoft neural voices via edge-tts: zh-CN-YunyangNeural and en-US-GuyNeural. Runtime speech is bundled WAV audio. It is not a recording of the developer's own voice. Synthesis metadata is retained in `production/audio-catalog.json`.
- Button, warning, star-collection, success/end and block-topple effects were synthesized for this project; they are not third-party field recordings.

No permissive open-source license is granted for the project as a whole by this notice. Publishing this repository makes the source available for review; dependency licenses do not automatically license the application or third-party speech services.

- Training environments (1.8.1): tree trunks/branches derive from user-approved Tripo generations, with locally rebuilt twigs and leaf geometry. Ground/leaf imagery was generated for this project with built-in image generation. Structural scenery, grass, ferns and study furniture were authored locally with Three.js and custom GLB tooling. Ambient tracks were synthesized locally, not recorded in a private location. Provider terms continue to apply to Tripo outputs; no broader license is implied. See `docs/ENVIRONMENTS.md`.

- Lakeside visual increment (1.8.2): oak albedo and sky-only dome texture were produced with built-in image generation; exact prompts are retained in `production/environments/lake-v7/texture-prompts.json`. Static deck shading is locally baked from existing tree/rail geometry; distant individual leaves and side-bank plants are locally authored. No additional paid Tripo generation was submitted for this increment.

- Forest/study increment (1.8.3): leaf, ground and fabric albedos were generated with built-in image generation. Exact prompts and provenance are retained in `production/environments/forest-study-v7/texture-prompts.json`. Furniture, book/plant details, terrain and static light baking were authored locally; approved Tripo branch geometry is retained. No new paid Tripo generation was submitted.
