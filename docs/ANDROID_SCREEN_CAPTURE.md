# Android screen-capture foundation

This branch adds a user-consented Android MediaProjection capture smoke test.

## React Native API

The native module is available as `NativeModules.GameStreamScreenCapture`:

```ts
import {NativeModules} from 'react-native';

const capture = NativeModules.GameStreamScreenCapture;
const grantedAndStarted = await capture.requestPermission();
if (!grantedAndStarted) {
  // The user declined the Android screen-sharing prompt.
}
await capture.stopCapture();
```

The Android system displays its own screen-sharing consent prompt. The capture runs in a
foreground service with a persistent notification when notifications are permitted.

## Current scope and limitations

- Captures the device display into an Android ImageReader surface after explicit consent.
- Frames are immediately closed; this is only a capture/permission lifecycle smoke test.
- No video encoder, audio capture, scene compositor, RTMP connection, platform adapter,
  multi-destination delivery, or streamer-only overlay is included yet.
- Android system screens that are marked secure may not be capturable.
- A fresh MediaProjection consent is required for each new capture session.

Before release, add runtime notification-permission UX, lifecycle/error events back to
JavaScript, device testing across Android versions, and the encoder/broadcast pipeline.
