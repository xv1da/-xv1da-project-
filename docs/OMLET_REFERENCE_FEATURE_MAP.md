# Omlet Arcade APK — independent feature reference

Reference examined: user-provided `mobisocial.arcade_1.111.9.apk`.

This document records feature categories and resource/class-name evidence found by static inspection. It is a product-design reference only. GameStream Hub must use its own implementation, UI, names, graphics and code; do not copy Omlet source code or proprietary assets.

## Observed feature areas

- Stream setup: dedicated start-stream layouts, platform selection rows, stream details, stream settings and countdown/resume UI.
- HUD editor: HUD preview/settings layouts in both portrait and landscape resource variants; settings resources for camera, colour, custom image, donation/message, links and toolbar controls.
- Live controls: stream settings, quality settings, bitrate-related controls and a stop-stream icon/resource.
- Chat: multiple public-chat and stream-chat layouts; class-name strings include chat overlay variants.
- Transport/capture: class-name strings and resources indicate Android MediaProjection capture, RTMP settings, video bitrate and frame-rate handling.
- Multi-destination: class-name/string references include multi-stream and relay-to-multistream concepts. The APK also contains multi-stream permission/subscription-related UI; GameStream Hub's product requirement is free multi-platform streaming.

## GameStream Hub implementation requirements derived from this review

1. Setup flow: destination list, per-destination connection status, stream title/details, quality settings and a clear pre-live review.
2. Scene/HUD editor: full-screen viewer-facing landscape preview; editable banner, footer, camera and public overlays; movable/resizable elements; save named scenes.
3. Streamer-only HUD: private transparent chat and start/stop controls remain on the player's device and must not be composited into the viewer output.
4. Broadcast pipeline: capture game frames, compose viewer overlays, encode video/audio, then deliver to destinations. Screen capture alone is not a working stream.
5. Multi-stream: keep the user-facing feature free, while clearly showing which destinations are connected and whether each destination is live or failed.
6. Chat: provide one unified streamer chat panel only where supported platform APIs/permissions allow it.

## Evidence limitations

This was static APK inspection, not a live walkthrough. Binary Android resources were not fully decoded into screen mockups, and the app was not installed or executed. Resource names and class-name strings indicate feature areas, not proof of every runtime behaviour or API capability. Validate the UX against screenshots/video supplied by the user and test GameStream Hub on a physical Android device.
