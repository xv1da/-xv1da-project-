# GameStream Hub — Native Streaming Build Plan

## Product decisions (2026-12-17)

- Product is a native mobile application, not a website/PWA.
- Launch audience: global.
- Business model: free. No subscriptions, paywalls, paid multistream limits, paid layout tools or mandatory in-app purchases.
- No advertising is required for the initial launch.
- Core streaming and creator tools must remain free. Any future optional monetisation would require a separate explicit product decision.

## Repository audit

The target repository is `xv1da/-xv1da-project-`, with `main` as its default branch. Work is isolated on `feature/native-streaming-rebuild`.

- The previous `App.tsx` was browser-oriented React despite React Native dependencies.
- No tracked `android/` directory, `ios/` directory or GitHub Actions workflow exists yet. A native APK/IPA cannot currently be built from this checkout.
- The former `useStreaming.ts` uses browser `getDisplayMedia` and `MediaRecorder`; it records WebM locally and does not publish RTMP/RTMPS.
- No genuine platform output connections exist in the old stream-start path.
- Stream keys require Android Keystore / iOS Keychain protection and must never enter logs or analytics.
- `xv1da/OmniRoute` is an AI gateway, not a video or RTMP routing engine.

## Current implementation progress

- Replaced the browser-oriented application screen with a React Native screen.
- Added the React Native `index.js` entry point.
- Added an opt-in diagnostic event collector and shareable text bug report.
- Added unit tests for diagnostic report content and basic credential/URL redaction.
- Added a GitHub Actions workflow to run diagnostic tests, lint, TypeScript typecheck and build a debug APK on pushes and pull requests.
- Removed 62 confirmed unused browser/PWA and web UI component files from this native branch; preserved reusable stream presets, app artwork and iOS reference files.
- Added the React Native 0.85 Android Gradle project, wrapper, application manifest, Kotlin activity/application classes and launcher resources.
- Added the RootEncoder 2.8.2 Android media library and a native React Native bridge for screen-capture consent, start/stop requests and per-destination status events.
- Added a foreground Android screen-streaming service using MediaProjection and RootEncoder's experimental MultiStream RTMP fan-out class. It uses `MixAudioSource` for microphone plus eligible game/media playback on Android 10+, with microphone-only fallback on older versions. The first CI debug APK build has succeeded; live RTMP delivery and lifecycle behavior remain unverified on physical devices.
- Connected native stream/permission status events to the opt-in diagnostic event whitelist. Arbitrary strings, URLs and raw exception text are excluded from diagnostic reports.
- Added Android build-output and local SDK paths to `.gitignore`.
- The initial report excludes credentials, destination URLs and user content by design.
- The studio screen explicitly states that live streaming is under development; it does not claim a stream is live.
- Changes are isolated to this feature branch. The default branch is untouched.

### Diagnostic foundation limitations

The first diagnostics implementation is intentionally small: events are held in memory for the current app session and shared only when the user taps the report button. It is not yet persistent across restarts and does not yet collect native crash traces, device model, OS build, encoder statistics or per-destination metrics. Those require the Android native project and native diagnostics integration.

## Core product workflows

1. Configure YouTube, Twitch, Facebook Live and custom RTMP/RTMPS destinations using provider-supported stream URLs and keys.
2. Preview phone screen capture, microphone and optional camera.
3. Build scenes with draggable/resizable camera, image, text, banner and overlay layers.
4. Choose resolution, frame rate, bitrate and audio options supported by the device/network.
5. Start/stop a live session and see per-destination connection/health state.
6. Save reusable scenes, overlays and banners locally.
7. Generate an opt-in diagnostic report after testing, with secrets excluded.

## Implementation sequence

### Phase 1 — Native application shell
- Commit a complete React Native Android project and reproducible Android build workflow.
- Keep browser-only UI dependencies out of the native app.
- Add app versioning, release channels and smoke tests.

### Phase 2 — Android capture and streaming engine
- Implement MediaProjection capture with explicit user consent and a foreground service/notification while capture is active.
- Implement camera/microphone capture, audio routing, orientation handling, lifecycle handling and thermal/battery safeguards.
- Composite scene layers into encoded output using a native rendering pipeline.
- Encode H.264 video and AAC audio using Android MediaCodec where supported.
- Publish to each destination through independent RTMP/RTMPS outputs, with per-destination retry/status handling. Never claim a stream is live until an output connection succeeds.
- Prefer direct device-to-destination publishing to avoid requiring a paid relay server; warn about bandwidth/CPU costs as destinations are added.

### Phase 3 — Free scene editor and persistence
- Add free templates, text/image layers, banners, camera frame, positioning, scaling, visibility and scene switching.
- Store scenes and destination settings securely; protect stream keys with secure platform storage.
- Add import/export for overlay assets with size/type limits.

### Phase 4 — Diagnostics and verification
- Persist opt-in logs safely; redact credentials and personal content.
- Add device model, OS version, app version, native crash traces, encoder metrics and per-destination state.
- Add report preview and explicit user-controlled share action.
- Add Android unit/instrumentation tests and GitHub Actions for lint, typecheck, tests and debug APK.
- Test on physical Android devices, including permission denial, app backgrounding, rotation, network loss, destination failure and thermal throttling.

### Phase 5 — Store preparation
- Add privacy policy, data-safety disclosures, permission rationale, support contact, store screenshots and content ratings.
- Create a separate iOS implementation using ReplayKit and Apple's supported broadcast/capture APIs; validate App Store rules and entitlements independently.

## Acceptance gates

- Debug APK installs and opens on a physical Android phone.
- Screen capture and microphone consent are explicit and revocable.
- At least one RTMP destination receives a verifiable live stream.
- Two destinations receive the same live session concurrently, with separate status and failure handling.
- Scene edits are visible in encoded output, not only local preview.
- Stream keys are not exposed in logs, crash reports or plaintext exports.
- Diagnostic reports are opt-in and exclude secrets.
- CI produces a reproducible APK; release signing uses owner-supplied secrets.
- Store submission assets, privacy disclosures and policy checks are complete.

## Store approval and signing

Google Play and Apple App Store approval are external decisions and cannot be guaranteed by source code or CI. Release signing requires owner-controlled credentials. No signing keys, passwords, store account credentials or API secrets should be committed to this repository.

## Current status — audited 2026-12-28

The native Android project, MediaProjection/RootEncoder streaming service, encrypted destination credential storage, local scene storage, landscape scene editor, text/banner stream rendering, opt-in in-memory diagnostic report, and GitHub Actions debug-APK workflow are present on `feature/native-streaming-rebuild`.

Latest verified Android build:
- Branch head: `1a90f11a189596e36eedcbc6ee78343b1007a3`.
- Workflow run: [52252669964](https://github.com/xv1da/-xv1da-project-/actions/runs/52252669964), completed successfully on 2026-12-28.
- Unit tests, lint, TypeScript typecheck, Android debug APK build and artifact upload all succeeded.
- Artifact: `GameStreamHub-debug-apk`, 45,165,020 bytes (approximately 45.2 MB), expires 2027-03-28.
- This confirms CI compilation and packaging only. It does not prove installation, working screen capture, successful RTMP delivery, audio quality, overlay privacy or performance on a physical phone.

Follow-up changes on this branch refresh Android overlay permission when the app returns from Settings, correct the stale permission-ready message, and improve the scene editor's direct manipulation. The editor now records the layer's drag origin to avoid cumulative movement errors, exposes rotation and delete controls, and the native text/banner renderer applies each layer's rotation. The latest branch head (`1a90f11a189596e36eedcbc6ee78343b1007a3`) passed the full Android CI workflow on 2026-12-28: unit tests, lint, TypeScript typecheck, debug APK build and artifact upload all succeeded. Artifact: `GameStreamHub-debug-apk`, approximately 45.2 MB, workflow run [52252669964](https://github.com/xv1da/-xv1da-project-/actions/runs/52252669964), expires 2027-03-28. This confirms build/package success only; physical-device installation and streaming behavior remain unverified.

### Implemented but limited
- RTMP/RTMPS destination configuration supports up to three saved outputs; platform entries are manual server/key presets, not OAuth integrations.
- Android MediaProjection screen capture and RootEncoder multi-output publishing are wired in the native service, but actual live delivery and reconnect behavior have not been validated on hardware.
- Audio uses microphone plus eligible playback capture on Android 10+ where supported, with older-version fallback; game compatibility and audio mix still need testing.
- The 16:9 landscape editor can save/load scenes, drag/select layers, nudge, resize, rotate, change opacity, hide/show and delete layers, and edit text/banner content. The native renderer currently draws only text and banner layers (including their rotation). Camera, image, chat and event layers are not yet composited into the broadcast.
- The floating private chat panel is only a movable preview shell. It has no provider connection and no real viewer messages. It is deliberately blocked while streaming because private-window exclusion from MediaProjection has not been proven on the user's device.
- Diagnostics are opt-in and privacy-filtered but currently in-memory only; persistent logs, crash traces, device/OS details, encoder metrics and destination health telemetry are outstanding.

### Outstanding work before beta acceptance
1. Validate APK installation and app launch on the user's realme C67 and at least one additional Android device.
2. Verify one RTMP destination end-to-end, then two simultaneous destinations, including audio, landscape orientation, stop/restart and network failure.
3. Complete native camera composition, image assets, draggable/resizable scene layers and consistent preview-to-broadcast rendering.
4. Select and implement at least one official chat provider integration; do not fabricate messages. Then validate private chat visibility while gameplay is foregrounded and prove that it never leaks into the viewer stream before enabling the HUD during a broadcast.
5. Add robust reconnection, foreground/background lifecycle handling, thermal/battery safeguards, persistent diagnostics and device-side smoke/instrumentation tests.
6. Review dependency audit findings and update dependencies selectively, without unverified breaking upgrades.
7. Complete privacy policy, permission disclosures, release signing, store assets and a separate iOS ReplayKit implementation. Store approval remains an external decision.

### Repository hygiene
The branch contains native Android build files, the debug keystore used for debug APK signing, platform reference files and some legacy image assets. Keep required build/signing inputs and iOS reference material; do not delete files solely because they are not imported by the Android JavaScript bundle. Review each legacy asset against actual references before removal. The default `main` branch remains untouched.


### OmniRoute integration boundary

The separate `xv1da/OmniRoute` repository is an AI/API gateway, not an RTMP relay, video encoder, or live-chat provider. It must not sit in the media path or receive stream keys. A future optional AI helper may use an owner-deployed OmniRoute endpoint for layout suggestions and troubleshooting, but that requires a deployed endpoint, server-side credentials, explicit privacy controls and a defined API contract. Until those exist, GameStream Hub remains usable without OmniRoute and no gateway credentials are embedded in the APK.


## Progress update — 2026-12-29

- The latest privacy-hardening change is committed at `5a5c77a23c852de3d56450faf1f576ca8399ce27`. Diagnostic events are cleared when Debug Mode is turned off, and microphone-permission failure events are recorded only while Debug Mode is enabled.
- GitHub Actions run [52509236525](https://github.com/xv1da/-xv1da-project-/actions/runs/52509236525) completed successfully. It passed the configured tests/lint/typecheck/build workflow and uploaded `GameStreamHub-debug-apk` (45,166,578 bytes; SHA-256 `608f428e78b296df26fb0866b13ff92ff66e7dacad14a52f4c367cecede3ca3c`; expires 2027-03-29). This is a CI build result, not physical-device validation.
- The native renderer still composites only text and banner layers. Camera, image, chat and event layers remain unsupported in the encoded output. The editor's camera/chat frames are placeholders.
- Camera implementation investigation: RootEncoder 2.8.2 supports a single primary `VideoSource` on `MultiStream`; replacing `ScreenSource` with a camera source would stop capturing gameplay rather than add a picture-in-picture camera. RootEncoder documents OpenGL filters and `ViewFilterRender`, which provide a possible composition route for a camera preview view, but this must be prototyped with camera permission/lifecycle handling and verified in the encoded output. The optional `extra-sources` CameraX source is a video source, not by itself a second composited layer. Do not add it as a source swap and claim camera overlay support.
- Camera privacy and player-view isolation remain acceptance requirements: the camera must be included in the viewer's encoded scene without placing a persistent obstructing overlay over the game being played. Device testing is required before enabling the feature.
- The private chat HUD remains disabled during streaming. MediaProjection capture exclusion has not been proven, and there is no connected provider or real chat feed yet.

### Next implementation gates
1. Prototype a camera preview as a composited `ViewFilterRender` layer while retaining `ScreenSource` as the primary gameplay source; confirm the exact RootEncoder 2.8.2 API and camera lifecycle before implementation.
2. Add camera permission request/denial/revocation handling and release camera resources on stop, service failure and app teardown.
3. Verify the encoded stream includes the camera box and that the player's gameplay view is not obstructed.
4. Add image/logo asset loading and event/chat layers only with real data sources and bounded asset handling.
5. Run the debug APK on the user's realme C67 and a second Android device; CI success alone is not a substitute.
