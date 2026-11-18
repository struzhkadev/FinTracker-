# Documentation

Every guide exists in English and Russian, except `04` and `05`, which were written in English from
the start and have no Russian original.

## Layout

```
docs/
  00-setup-windows.md            RU  environment setup and first run (Windows)
  01-firebase-google-sign-in.md  RU  Firebase project and Google Sign-In
  02-troubleshooting.md          RU  common problems and fixes
  03-audit.md                    RU  audit report
  03-localization.md             RU  localization internals
  04-architecture.md             EN  layers, data flow, schema, conventions
  05-design-system.md            EN  tokens, typography, components, layout rules
  en/
    00-setup-windows.md          EN
    01-firebase-google-sign-in.md EN
    02-troubleshooting.md        EN
    03-audit.md                  EN
    03-localization.md           EN
```

The Russian files are the originals; the files in `docs/en/` are their English translations and are
kept in sync with them.

## Start here

| # | Document | When to read it |
| --- | --- | --- |
| — | [README.md](../README.md) | Project overview, stack, installation, commands |
| 00 | [en/00-setup-windows.md](en/00-setup-windows.md) · [ru](00-setup-windows.md) | First time on a Windows machine: JDK, Android SDK, emulator, first build |
| 01 | [en/01-firebase-google-sign-in.md](en/01-firebase-google-sign-in.md) · [ru](01-firebase-google-sign-in.md) | Connecting a Firebase project and enabling Google Sign-In |

## Build and debug

| # | Document | When to read it |
| --- | --- | --- |
| 02 | [en/02-troubleshooting.md](en/02-troubleshooting.md) · [ru](02-troubleshooting.md) | Sign-in fails, Gradle fails, the emulator misbehaves, a full reset is needed |
| — | [../scripts/build-android.ps1](../scripts/build-android.ps1) | Building a release APK |

## Reference

| # | Document | When to read it |
| --- | --- | --- |
| 04 | [04-architecture.md](04-architecture.md) | Layers, data flow, Firestore schema, subscriptions engine, notifications, recipes |
| 05 | [05-design-system.md](05-design-system.md) | Tokens, typography, surfaces, components, layout rules, icons |
| 03 | [en/03-localization.md](en/03-localization.md) · [ru](03-localization.md) | How translation works, how to translate a screen, how to add a language |

## History and quality

| # | Document | When to read it |
| --- | --- | --- |
| 03 | [en/03-audit.md](en/03-audit.md) · [ru](03-audit.md) | Audit report: bugs found, risks, business logic, what was fixed |

## Asset guides

| Document | Contents |
| --- | --- |
| [../assets/services/README.txt](../assets/services/README.txt) | Adding a subscription service logo (RU) |
| [../assets/ui/README.md](../assets/ui/README.md) | What the images in `assets/ui` are for (RU) |

## Keeping the docs honest

- A change in behaviour updates the document that describes it in the same pull request — in both
  languages, if the document has a translation.
- Numbers (versions, ports, sizes) live in one place — link to the code instead of copying values that
  will drift.
- Screenshots used in documentation live in `screenshots/` and are referenced, not embedded as base64.
