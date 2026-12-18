# Private in-game chat HUD — Android implementation plan

## User-visible behavior

The streamer can open a small floating chat panel while an Android game is in the foreground. The panel must be movable, collapsible, dismissible and adjustable for size and opacity. It must not cover important game controls by default. The streamer can read incoming messages without leaving gameplay.

The chat HUD is private to the streamer. It must never appear in the encoded broadcast sent to viewers. Viewer-facing scene elements (top banner, footer, text, camera and approved event widgets) are a separate composition rendered into the outgoing video.

## Architecture boundary

1. **Chat provider adapter** receives messages from one officially supported provider at a time. Authentication, access scopes, token refresh, rate limits and platform terms must be handled explicitly. Never simulate viewer messages or scrape private endpoints.
2. **Private chat state** is held separately from the scene JSON and the video renderer. Do not serialize chat messages into saved scenes or pass them to `SceneOverlayView`.
3. **Android HUD service** owns a distinct `TYPE_APPLICATION_OVERLAY` window after the user grants Android's “Display over other apps” permission. It exposes a visible stop/close control and stops when the stream ends or the user revokes the feature.
4. **Capture privacy barrier** must be proven before the HUD is enabled during a stream. Use a secure window configuration for the HUD where supported, then verify on actual Android devices that the HUD is excluded from MediaProjection output. Do not assume that a separate window is automatically private. Do not rely on a visual test inside the app.
5. **Broadcast renderer** remains independent. `ScreenStreamingService` composes only explicitly viewer-facing scene layers into the outgoing video. Chat text, controls, private notifications and credentials must never enter this renderer.

## Important platform and device risks

- Android overlay permission is special app access, not a normal runtime permission. Provide a clear explanation and open the system settings screen only after the user requests the HUD.
- Android version, OEM customizations and capture implementations can affect overlay behavior. The target realme device must be tested, and compatibility should not be claimed based only on emulator results.
- A secure overlay can be omitted from screen capture, but the exact behavior must be validated with the app's MediaProjection + RootEncoder pipeline. If privacy cannot be proven on a device, disable the in-game HUD while screen capture is active on that device and offer second-device chat monitoring instead.
- Overlay accessibility, touch passthrough and game compatibility need explicit testing. Avoid blocking game input; provide a compact collapsed bubble and a clear drag handle.
- Android background execution and foreground-service restrictions must be respected. The HUD must have a clear lifecycle and must not leave a permanent window after stop/crash/reboot.

## Delivery sequence

### A. Permission and lifecycle foundation
- Add a dedicated native module API to query overlay permission, open the system permission page, start the HUD and stop it.
- Add a dedicated service and notification/lifecycle handling; do not couple chat UI to the streaming GL view.
- Add explicit UI status for permission granted/denied and HUD running/stopped.
- Add unit tests for permission-state mapping and lifecycle command validation.

### B. Capture-exclusion proof (blocking gate)
- Build a test-only HUD showing a conspicuous synthetic marker.
- Record the device screen through the same MediaProjection path used by streaming.
- Inspect the captured/encoded output on a second device and confirm the marker and all private HUD text are absent.
- Repeat with HUD expanded, collapsed, moved, resized, translucent, and while app/game changes foreground.
- Test on the supported Android versions and physical OEM devices, including the user's realme phone.
- If any private pixels leak into the capture, do not ship or enable the HUD during streaming on that device.

### C. One real chat provider
- Select one provider and use its official documented chat interface and authentication.
- Add a provider adapter, connection state, reconnect/backoff, message limits and safe token storage.
- Use synthetic test messages only in a clearly labelled development test mode.
- Confirm real incoming messages appear in the private HUD while the game is foregrounded and remain absent from viewer output.

### D. Usability and acceptance
- Move, resize, collapse, reopen, adjust opacity and dismiss the HUD without leaving gameplay.
- Provide a one-tap emergency hide/stop action.
- Stop the HUD when streaming stops, permission is revoked, or the service is shut down.
- Test game input responsiveness, battery/thermal impact, network interruptions and app lifecycle.
- Do not mark the feature complete until the second-device broadcast check proves private chat is not visible to viewers.

## Current status

The current Android project does **not** yet contain the overlay permission flow, chat service, provider connection or live in-game HUD. The scene editor's private-chat layer is a layout placeholder only. The current stream renderer intentionally ignores chat layers. This document defines the implementation and privacy acceptance gate; it does not claim the feature is implemented.
