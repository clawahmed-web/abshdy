# PATCH-068-R2 — local voice diagnostics

R2 extends the R1 local diagnostics report with offline speech subsystem state: TextToSpeech initialization outcome, presence of installed offline Arabic/English voices, selected voice locale, active recognizer state, and bounded last recognition/speech issue codes. No transcript, audio, credential, or automatic network transfer is included. Speech failures now retain a compact local reason for troubleshooting.

Verification: source and diff reviewed. This CI-tracking commit is on the repository's configured `chatgpt/patch-*` workflow branch; exact-head Android/Node CI is pending. No physical handset, speech recognition, or TTS playback is claimed. R1's reported basic chat/voice failures remain unresolved until the owner shares the copied local diagnostics report from the failing handset.

Next: run exact-head CI; if it passes, request the local report and isolate the first failing subsystem before changing inference or speech behavior.

- Final docs-updated HEAD `7b6b0793a7a871fc23515b76525871ae57b9a42e` also passed run [53146586528](https://github.com/clawahmed-web/abshdy/actions/runs/53146586528): Node tests and Android debug/unified preview build/test passed; publication was skipped on this non-develop branch.