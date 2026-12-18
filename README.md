# MotionPop

[Play MotionPop on GitHub Pages](https://bornacegk.github.io/motion-pop/)

Six 60-second browser games: Cricket Sixes, Target Rush, Halo Hold, Action Shuffle, Pulse Pop and Pin Rally. Play with a webcam or use the camera-free practice controls.

## Run locally

Use Node.js 22.12 or newer and a WebGL 2 browser.

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. Camera access requires localhost or HTTPS. Frames are processed in the browser, and high scores are stored locally.

For Cricket Sixes, clear the area and use a plastic bat with bright tape near the tip. Select the tape in the camera preview. Use short, gentle swings and no real ball.

Run `npm test` for motion and scoring tests or `npm run build` to generate a production build. Pushes to `main` automatically test and deploy the arcade to GitHub Pages using `npm run build -- --base=/motion-pop/`.

## Third-party assets

The local motion runtime uses [MediaPipe Tasks Vision](https://github.com/google-ai-edge/mediapipe) and Google's [Pose Landmarker Lite model](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker). The bundled MediaPipe runtime is distributed under the [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0).
