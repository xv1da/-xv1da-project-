# Android-native foundation: verified gap analysis

## Why this work is separated

The current repository contains React Native dependencies and iOS project files, but the checked `main` tree does not contain an `android/` directory. It also contains Vite/browser entry points (`main.tsx`, `vite.config.ts`, `index.html`) and a browser capture hook (`useStreaming.ts`) based on `navigator.mediaDevices.getDisplayMedia` and `MediaRecorder`.

The browser capture hook is not an Android gameplay-capture implementation and must not be reused as if it were one. The AppDeploy web studio is a separate web application and is not the native Android runtime.

This branch records the verified starting point before adding native files. No existing app files are removed or overwritten.

## Required Android foundation

Create and validate a standard React Native Android project matching the repository's installed React Native version (0.85.3) and application identity (GameStreamHub). The generated Android template must supply the Gradle wrapper, root and app Gradle configuration, manifest, MainActivity, MainApplication, package namespace, and native build settings as one coherent set. Do not hand-mix template versions.

## Native gameplay overlay architecture

The Android implementation must use a native foreground service with an ongoing notification and explicit user-visible start/stop actions. Android's MediaProjection permission flow must be initiated by a visible user action and its grant result passed securely to the service. The service must handle revocation, process/service teardown, notification actions, and Android foreground-service type/permissions for the supported OS versions.

The streamer-only control/chat overlay must be a separate Android overlay window, subject to the platform's overlay permission and user controls. It must be movable, touch-resizable, transparent, hideable, and excluded from the viewer broadcast composition. Never capture or relay this private overlay.

The viewer composition (gameplay, top banner, bottom footer, optional camera and optional public elements) must be rendered into the capture/encoder pipeline. The private chat/control layer must remain outside that composition. The editor preview should show the viewer composition in a phone-friendly setup screen while the broadcast output remains landscape 16:9.

## Broadcast and chat integration boundaries

A real streaming milestone requires an Android-compatible encoder and an authenticated server-side relay that fans out to each configured destination. Destination keys must be stored securely and must never be logged or returned to the client. A UI selection of YouTube, Twitch, Kick, Facebook, or custom RTMP is not proof that a platform adapter or relay exists.

Unified chat requires authenticated, permissioned provider adapters and a normalized message schema. OmniRoute is an AI gateway and can support AI features; it is not a screen-capture service, encoder, RTMP relay, or chat-provider adapter.

## Acceptance checks before an installable test build

1. A clean Android debug build succeeds from a fresh checkout using the committed Gradle wrapper.
2. The app installs and launches on a physical Android device.
3. Start capture invokes the Android system consent flow; deny/revoke paths are handled without crashes.
4. The foreground notification can stop capture even when the app is backgrounded.
5. Start/stop controls remain visible and usable during gameplay without being included in viewer output.
6. Private chat overlay can be moved, resized, hidden, and restored; a captured test recording confirms it is absent.
7. A viewer test recording confirms the banner/footer/camera composition is actually encoded, not merely drawn in a web preview.
8. Streaming is not labelled LIVE until a real relay confirms output and destination health.

## Current status

This file is an engineering baseline only. It does not claim that native capture, overlay windows, encoding, relay fan-out, or platform chat adapters have been implemented. The next implementation step is to generate and commit the complete Android project from the exact React Native 0.85.3 template, then build and test it before wiring the native modules.
