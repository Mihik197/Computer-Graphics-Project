# GlobeTrekker Implementation Plan

## Overview
- **Goal:** Build and deploy a browser-based 3D flight game that fulfills the requirements set out in `PRD.md` within a 2-week sprint.
- **Tech Stack:** JavaScript (ES6 modules), Three.js, HTML/CSS, Vite (for bundling/dev server), GitHub Pages for deployment.
- **Team:** Solo developer (adjust as needed).
- **Definition of Done:** All primary goals complete, smooth gameplay loop, deployed to GitHub Pages, final report drafted.

## Milestones & Timeline (14 Days)
- **Day 1: Project setup & groundwork.**
- **Days 2-4: World rendering & camera prototype.**
- **Days 5-8: Player controller & gameplay loop.**
- **Days 9-10: UI integration & polish.**
- **Days 11-12: Stretch goal assessment & lightweight enhancements.**
- **Days 13-14: Testing, documentation, deployment, final report.**

## Step-by-Step Plan

### 1. Preparation (Day 1)
1. Review `PRD.md` to confirm scope and success metrics.
2. Create project repo structure:
   - `src/` for application code (modules for rendering, controls, gameplay, UI).
   - `public/` for static assets (textures, favicon).
   - `docs/` for deployment output (GitHub Pages).
3. Initialize project tooling:
   - Run `npm init vite@latest globetrekker -- --template vanilla`.
   - Configure ESLint + Prettier for code quality.
   - Install Three.js via npm.
   - Add basic npm scripts (dev, build, deploy).
4. Establish Git workflow (main branch + feature branches) and push initial commit.

### 2. Core Rendering & Scene Foundation (Days 2-3)
1. Build base scene in `src/main.js`:
   - Set up renderer, scene, and perspective camera.
   - Add orbit controls (temporarily) for inspection.
2. Implement Earth sphere module:
   - Load equirectangular texture from `public/assets/textures/earth.jpg`.
   - Create sphere geometry and apply texture with basic material.
3. Configure lighting:
   - Add directional light (sun) and ambient fill light.
   - Verify shading and texture orientation.
4. Add background:
   - Start with solid color, leave hook for starfield texture.
5. Commit with screenshots for progress tracking.

### 3. Camera Prototype (Day 4)
1. Replace orbit controls with custom third-person follow camera module.
2. Implement camera smoothing (lerp) and stable up vector logic.
3. Create debugging view toggle (e.g., switch to free camera using key press) for testing.
4. Write quick doc comment explaining camera math.

### 4. Player Controller & Movement (Days 5-6)
1. Create aircraft entity module with placeholder mesh (box or low-poly plane model).
2. Implement input handling using event listeners (keyboard Arrow/A-D for yaw, W/S for optional pitch if needed, but keep scope simple).
3. Update movement logic:
   - Maintain constant forward speed.
   - After each movement, normalize position vector to keep altitude constant above sphere radius.
4. Add trail renderer approximation:
   - Use Three.js custom line/mesh or ribbon effect.
5. Integrate with camera follow system and validate smooth motion around globe.

### 5. Gameplay Loop (Days 7-8)
1. Destination system:
   - Create data set of (lat, lon, country, city).
   - Write helper to convert lat/lon to 3D coordinates on sphere surface.
2. Delivery logic:
   - Spawn destination marker mesh at target coordinates.
   - Detect proximity (distance threshold) to marker.
   - Require key press (`Space`) when within radius to confirm delivery.
3. Randomize next destination upon success, ensuring no immediate repeats.
4. Add success/failure feedback hooks for UI.

### 6. UI Layer (Days 9-10)
1. Build overlay UI with HTML/CSS:
   - Destination display panel.
   - Feedback toast (e.g., `Package delivered!`).
   - Controls hint panel.
2. Wire UI updates to gameplay events.
3. Ensure responsive layout and legible typography.
4. Record short gameplay clip or GIF for documentation (optional but useful).

### 7. Polish & Stretch Evaluation (Days 11-12)
1. Optimize performance:
   - Profile frame rate, adjust renderer settings (antialias, shadow map size).
   - Ensure texture sizes reasonable (compress if needed).
2. Evaluate stretch goals in priority order:
   - Atmospheric glow shader (simple Fresnel effect).
   - Stylized cloud layer (billboard sprites or textured sphere).
   - Sound effects (lightweight audio triggers).
3. If time constrained, document deferrals.

### 8. Testing & Bug Fixing (Day 13)
1. Conduct manual testing checklist:
   - Keyboard controls verification across browsers (Chrome, Firefox).
   - Delivery logic edge cases (approaching from different angles, repeated deliveries).
   - Camera stability near poles.
2. Fix discovered issues; add smoke tests (e.g., automated lint/format, simple unit tests for math helpers via Vitest if feasible).
3. Update README with usage instructions and controls.

### 9. Deployment & Documentation (Day 14)
1. Configure GitHub Pages deployment (Vite `base` path, GitHub Actions workflow or manual `npm run deploy`).
2. Validate live build on GitHub Pages (desktop + mobile browsers for UI sanity).
3. Draft final report outlining objectives, implementation details, challenges, stretch goals status, and future work.
4. Tag release and notify stakeholders.

## Deliverables Checklist
- Repo with clean commit history and README.
- Deployed site URL (GitHub Pages).
- Source assets stored in `public/assets/`.
- Implementation notes and final report in `docs/`.
- Recorded known issues and future improvements list.

## Risk & Mitigation Notes
- **Time constraint:** Prioritize core loop; defer stretch goals if behind schedule.
- **Performance:** Monitor draw calls and texture sizes early; avoid unnecessary post-processing.
- **Controls complexity:** Keep flight model simple (constant speed, limited inputs) to prevent scope creep.
- **Asset licensing:** Use NASA/CC0 textures only; document sources in README.
