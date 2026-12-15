# PATCH-068-G6 — TLS integration QA

G6 adds real loopback TLS integration regression using a generated ephemeral test certificate, reference bridge and mock local assistant API. Checks trust rejection, invalid token, capabilities, malformed JSON, extra tool fields, oversize payload, successful text task and expiry. Bridge rejects malformed JSON and rechecks expiry before dispatch. No live phone or actual third-party assistant tested; CI pending.

G5 candidate run 49663951834 passed Node and Android checks and was promoted to develop. G4 unified release run 49663564106 passed publication; one APK at preview-04a8943c9b6f. Physical device QA remains pending.

Next: verify CI, actual handset and compatible assistant before final acceptance.