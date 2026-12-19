# PATCH-068-H3 — scoped device-control foundation (partial)

H3 adds the first Android device-control building blocks on a separate draft PR. `DeviceControlPolicy` defines individual capability gates for app launch, file read, file write, file delete, device settings, and external sharing. Permanent deletion and external sharing require a fresh explicit confirmation; routine operations do not require a prompt on every step once the relevant in-app capability is granted.

`DeviceAppLaunchGateway` can open an installed Android app only when the in-app launch switch is enabled and its package is present in a reviewed non-financial package catalogue. Financial-app name/package markers are a secondary deny guard. The catalogue is intentionally not populated yet; unknown apps fail closed. The gateway only launches an app and does not automate its UI or inspect its content.

`DeviceFileGateway` uses user-selected Storage Access Framework `content://` URIs with scoped read/write URI grants. It supports bounded reads and writes (10 MiB maximum) and document deletion only after explicit confirmation. It does not scan arbitrary storage paths or claim unrestricted filesystem access.

Tests added for policy permission boundaries, fail-closed app selection, recognizable financial app markers, and confirmation requirements. These are JVM unit tests; the Android launch/file gateways have not yet been exercised on a physical phone.

## Verification and limitations

- GitHub Actions status for the latest candidate commit was not returned by the status/run lookup at checkpoint time; CI is **not verified**.
- No Android Studio/Gradle build result is claimed here.
- No physical-device test, UI wiring, accessibility service, notification listener, broad settings control, or multi-step task executor is included.
- The reviewed non-financial package catalogue and user-facing grant/settings UI are still required before app launching can be used.
- Banking, wallet, and payment apps remain excluded from all assistant-driven interaction. Marker detection alone is not a sufficient financial-app guarantee; the reviewed catalogue must be populated and audited before enabling general app interaction.
- Android platform permissions and user-granted SAF access remain mandatory.

## Next

H4: wire the scoped SAF picker/read/write flow into the Android Tools UI, with a visible permission state and per-file activity log; add focused tests and verify the file round-trip on a physical phone. Keep app launching disabled until the reviewed package catalogue and financial-app exclusion tests are complete.

The Tools app chooser and ChatGPT handoff are now routed through `DeviceAppLaunchGateway`; only the individually reviewed ChatGPT package is currently allowlisted. Other apps fail closed until their non-financial status is reviewed and added to the catalogue. The OS-level app-info screen remains a manual settings handoff, not assistant interaction.
