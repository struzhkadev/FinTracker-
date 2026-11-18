# Documentation

Reading order for a new developer, and an index of every document in this folder.

> New documents are written in English. Documents `00`–`03` were written earlier in Russian and are
> kept as they are; the table below marks the language of each one.

## Start here

| # | Document | Language | When to read it |
| --- | --- | --- | --- |
| — | [../README.md](../README.md) | EN | Project overview, stack, installation, commands |
| 00 | [00-setup-windows.md](00-setup-windows.md) | RU | First time on a Windows machine: JDK, Android SDK, emulator, first build |
| 01 | [01-firebase-google-sign-in.md](01-firebase-google-sign-in.md) | RU | Connecting a Firebase project and enabling Google Sign-In |

## Build and debug

| # | Document | Language | When to read it |
| --- | --- | --- | --- |
| 02 | [02-troubleshooting.md](02-troubleshooting.md) | RU | Sign-in fails, Gradle fails, emulator misbehaves, need a full reset |
| — | [../scripts/build-android.ps1](../scripts/build-android.ps1) | RU comments | Building a release APK |

## Reference

| # | Document | Language | When to read it |
| --- | --- | --- | --- |
| 04 | [04-architecture.md](04-architecture.md) | EN | Layers, data flow, Firestore schema, subscriptions engine, notifications, recipes |
| 05 | [05-design-system.md](05-design-system.md) | EN | Tokens, typography, surfaces, components, layout rules, icons |
| 03 | [03-localization.md](03-localization.md) | RU | How translation works, how to translate a screen, how to add a language |

## History and quality

| # | Document | Language | When to read it |
| --- | --- | --- | --- |
| 03 | [03-audit.md](03-audit.md) | RU | Audit report: bugs found, risks, business logic, what was fixed |

## Asset guides

| Document | Language | Contents |
| --- | --- | --- |
| [../assets/services/README.txt](../assets/services/README.txt) | RU | Adding a subscription service logo |
| [../assets/ui/README.md](../assets/ui/README.md) | RU | What the images in `assets/ui` are for |

## Keeping the docs honest

- A change in behaviour updates the document that describes it in the same pull request.
- Numbers (versions, ports, sizes) live in one place — link to the code instead of copying values
  that will drift.
- Screenshots used in documentation live in `screenshots/` and are referenced, not embedded as base64.
