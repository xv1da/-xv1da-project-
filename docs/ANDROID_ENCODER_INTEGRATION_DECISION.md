# Android encoder integration decision

Status: selected candidate; integration and device validation still pending.

## Candidate

Use RootEncoder `com.github.pedroSG94.RootEncoder:library:2.8.2` as the first Android streaming-engine candidate. Its upstream README documents hardware/software video encoding, H.264, AAC, MediaProjection screen capture, RTMP/RTMPS, MP4 recording, and real-time OpenGL filters. The upstream screen-streaming sample uses a long-lived service and a screen source. This is a closer fit than maintaining a custom MediaCodec + RTMP stack in this app.

Upstream references:
- https://github.com/pedroSG94/RootEncoder
- https://github.com/pedroSG94/RootEncoder/wiki

## Integration boundary

The current GameStream Hub `ScreenCaptureService` is only a capture smoke test. It creates its own MediaProjection and ImageReader and discards frames. It must not run alongside a second MediaProjection owner for the same user consent token.

The integration should therefore replace the current frame-draining path with one RootEncoder-owned screen pipeline, not add a second projection session. Keep the React Native module as the permission/UI bridge, and have the Android foreground service own the streaming engine lifecycle.

Before dependency integration:
1. Confirm the exact 2.8.2 artifact coordinates resolve from JitPack in this repository's Gradle/AGP setup.
2. Inspect the tagged 2.8.2 public API and sample, rather than coding against a moving master branch.
3. Review the library license and include required notices.
4. Confirm Android 14+ MediaProjection consent/token lifecycle and foreground-service requirements against the library implementation.
5. Add a build-only integration first; then wire screen source and local recording before enabling RTMP.

## Viewer composition and privacy

The required broadcast canvas is landscape 16:9. The gameplay image, top banner, bottom footer, camera frame, and any public elements must be composed before video encoding. The private chat and streamer controls must be drawn in a separate Android overlay/window and must never be part of the captured/encoded source.

Do not rely on simply drawing HTML/React Native elements over the editor preview. A recording must verify that the same composition is present in the encoded video. Keep private chat outside the encoder input.

## Audio and destinations

Start with explicit audio choices and user consent: microphone, device audio where Android/provider policy permits, or a documented mix. Do not silently capture microphone audio.

RTMP output should initially support one destination and report connection state from the encoder. Multi-destination delivery is a separate relay/fan-out milestone; do not duplicate encoders or claim multistream merely because the UI can store multiple destinations.

## Acceptance tests

- Clean CI build with the pinned encoder artifact.
- Physical Android device: permission accept, deny, revoke, background/foreground, and stop.
- Local MP4 test recording plays and is landscape 16:9.
- Recorded output contains gameplay plus the viewer banner/footer/camera composition.
- A private chat/control overlay can be moved, resized, hidden, and restored, and is absent from the recording.
- RTMP single-destination test reports success only after the server accepts the connection and reports disconnect/failure accurately.
- Confirm thermal load, frame pacing, bitrate stability, and battery use on representative mid-range Android hardware.

## Current truth

No RootEncoder dependency has been added yet. No H.264/AAC encoding, MP4 recording, RTMP transmission, overlay compositing, microphone/device-audio capture, or physical-device test is claimed complete.
