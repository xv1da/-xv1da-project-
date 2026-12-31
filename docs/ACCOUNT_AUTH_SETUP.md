# Account sign-in implementation plan

## Approved sign-in methods
- Google account sign-in.
- Email and password sign-in.
- Email verification and password reset.
- Streamer profile setup after first successful sign-in.

## Provider
Firebase Authentication is the proposed identity provider. Authentication must be real; the app must never display a signed-in state until Firebase confirms a valid session.

## Required owner configuration
Before enabling real authentication, the app owner must create or provide access to a Firebase project and:
1. Register the Android app with package name `com.gamestreamhub`.
2. Enable Google and Email/Password providers in Firebase Authentication.
3. Add the Android SHA-1 and SHA-256 fingerprints for the signing certificate used for testing and later release.
4. Supply the generated `google-services.json` through a secure project configuration process. Do not commit private service-account credentials or signing keys.
5. Configure the authorised OAuth consent screen and support email for Google sign-in.
6. Provide the project-specific web client ID required by the Google sign-in SDK.

## Implementation gates
- Add compatible React Native Firebase and Google sign-in dependencies only after checking compatibility with the project's React Native 0.85.3 and Android Gradle/Kotlin versions.
- Keep Firebase configuration optional for local development so an absent owner config does not break the existing APK build.
- Implement loading, signed-out, signed-in, verification-required and recoverable-error states.
- Never store passwords in app preferences or logs.
- Test account creation, Google sign-in, sign-out, email verification, password reset, session restore and invalid credentials on a physical Android device.
- Do not claim authentication is operational until the configured build passes those tests.

## Initial profile fields
- Unique streamer username.
- Public display name.
- Optional profile image.
- Optional social links.
- Locale and time zone preferences.

## Product flow
Welcome → Sign in / Create account → Verify email when required → Create streamer profile → Home / Live Studio.

The app remains free. Authentication is for identity and profile continuity, not a subscription gate.
