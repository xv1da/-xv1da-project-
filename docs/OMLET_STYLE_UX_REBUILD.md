# GameStream Hub — Omlet-inspired mobile UX rebuild

## Purpose
Replace the current technical dashboard-first experience with a guided, mobile-first creator app. Reproduce familiar streaming workflows and capabilities, not Omlet Arcade's proprietary artwork, source code, logos, exact screen designs, or branding.

## Reference research
- Omlet Arcade setup walkthrough: https://www.youtube.com/watch?v=65DTUMxUJ0Q
  - account/profile, offline recording, Go Live, choose platform, settings, overlays, shield image, live chat, moderators, end stream.
- Android/iOS setup walkthrough: https://www.youtube.com/watch?v=2sGf3GtLKuM
  - stream setup and active in-stream functions.
- Omlet community/how-to guide: https://sites.google.com/view/minecraft-bedrock-resources/omlet-arcade
  - central plus action -> Go Live -> choose game, destination and title; app launches game and overlay; Live and Communities discovery.
- Historical stream settings/overlay reference: https://towerofsaviors.com/wp-content/uploads/2020/10/guideline-to-livestream-and-screen-recording.pdf
  - stream description, camera, microphone, quality, notifications, advanced settings, stream delay, overlay preview, shield image and start action.
- Omlet 1.86.2 release notes: https://www.apkmirror.com/apk/omlet-inc/omlet-arcade-stream-meet-and-play/omlet-arcade-stream-meet-and-play-1-86-2-release/
  - Stream Overlays 2.0 included social media, themes, viewer message, camera and image settings, plus welcome/farewell messages.

## Product principles
1. The app opens to a real home screen, not a long developer dashboard.
2. One prominent central Go Live action starts a guided wizard.
3. Every step is a dedicated mobile screen with Back/Next, progress and clear validation.
4. Stream setup should be understandable without knowing what RTMP means. Native platform OAuth is preferred; manual RTMP remains under Custom destination.
5. The studio shows a full-screen viewer preview and separate private streamer controls.
6. The user can save named overlay presets and choose them before going live.
7. No fake provider connections: show clear setup/connected states.
8. All core streaming and overlay features remain free.
9. Protect private chat and notifications: never render private player chat into the public stream.

## App navigation
Bottom navigation:
- Home: creator dashboard, recent streams, quick start, tips and recent activity.
- Discover: live creators and gaming categories (only when a real backend/feed exists; no fabricated live users).
- Go Live: prominent raised centre action.
- Inbox: unified platform chat, notifications and direct messages when providers are connected.
- Profile: avatar, username, channel links, connected platforms, settings and debug/report tools.

## Go Live wizard
1. Choose game: installed/recent games, search, manual game name, app launch action.
2. Choose destinations: YouTube, Twitch, Facebook, Kick, TikTok, Instagram where supported, plus Custom RTMP. Display account connection and eligibility clearly. Allow multiple destinations at no charge.
3. Stream details: title, description, category/game, visibility/privacy and optional tags.
4. Stream settings: resolution (device-supported 480p/720p/1080p), FPS, bitrate/auto, microphone, game audio, camera, orientation, notifications, DND, save local recording.
5. Overlay studio: select preset, full-screen viewer preview, add/edit banner, footer, text, image, camera frame, social handles, recent follower/subscriber alerts, welcome/farewell messages. Provide a shield/BRB scene. Private chat is shown only in the streamer HUD, never viewer output.
6. Safety check: notification privacy reminder, permissions, destination readiness, bandwidth warning and a short preflight test.
7. Countdown then live control room.

## Live control room
- Prominent elapsed timer, connection/health indicator, per-platform status, bitrate/FPS/dropped frames where available.
- Mic mute, camera toggle, switch scene, shield/BRB, open private chat, notifications/DND, end stream.
- Unified chat feed with platform identity; moderators and moderation controls only when platform APIs support them.
- Confirm before ending; show post-stream summary and recording status.

## Studio / overlays
- Full-screen portrait editor as requested by the owner, with a clear viewer-facing composition.
- Presets and layer controls; drag, resize, rotate, opacity, colour, text, visibility, safe-area guides.
- Preview must be honest: label placeholders where camera/image/event sources are not implemented.
- Public render pipeline must composite all supported viewer layers into encoded frames. Private HUD/chat must be excluded by architecture and verified on-device.
- Camera PiP requires a real camera source composed in the GL pipeline, not a drawn placeholder.
- Shield/BRB scene replaces gameplay with a chosen safe image/message while live.

## Current gap assessment (branch feature/native-streaming-rebuild)
- Current UI is one long scrollable technical dashboard.
- First screen is a guest/auth placeholder, not creator onboarding or home.
- Platform destinations are manual RTMP server/key only; platform OAuth isn't connected.
- No game-selection stage or guided stream setup wizard.
- Overlay editor has a preview, but native renderer currently composites banner/text only; camera and image layers are placeholders; private chat is correctly excluded.
- Unified chat UI exists but no real provider adapters are connected.
- No live discovery/community backend.
- Diagnostics exist but native metrics and crash traces are not yet integrated.

## Delivery sequence
### Phase 1 — UX foundation
- Build bottom navigation and Home/Discover/Inbox/Profile shells.
- Build Go Live wizard and route the current stream configuration through it.
- Move diagnostics and technical destination management under Settings/Advanced.
- Keep existing streaming service stable while changing navigation.

### Phase 2 — Creator setup
- Add real account/profile setup after Firebase config is supplied.
- Add game selection, stream details, preflight and local draft persistence.
- Add connected-account state model; do not imply OAuth is working until credentials/provider review are complete.

### Phase 3 — Studio and live control
- Improve preset gallery and editor.
- Implement camera/image compositing and shield scene in native renderer.
- Build live control room with honest health metrics.

### Phase 4 — Integrations
- Platform OAuth and chat adapters subject to each platform's APIs and approval.
- Unified chat, moderation and viewer alerts.
- Real discovery/community only with backend, reporting, moderation and privacy controls.

## Acceptance criteria
- New user can understand the app and reach Go Live without reading a technical dashboard.
- Go Live is reachable in one tap from bottom navigation.
- Each setup step can be revisited before broadcast.
- Multiple destinations are selectable without a paid tier.
- Streamer can preview the exact viewer-facing composition.
- Camera and image placeholders are never represented as working sources.
- Private chat is never present in encoded output.
- Every provider's connected state reflects a verified connection, not a UI toggle.
- Build, tests, lint and typecheck pass after each implementation phase.
