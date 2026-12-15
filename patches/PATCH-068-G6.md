# PATCH-068-G6 — TLS integration QA

G6 adds real loopback TLS integration regression using a generated ephemeral test certificate, reference bridge and mock local assistant API. Checks trust rejection, invalid token, capabilities, malformed JSON, extra tool fields, oversize payload, successful text task and expiry. Bridge rejects malformed JSON and rechecks expiry before dispatch. G6 candidate CI 49675296636 passed Node (including real loopback TLS fixture) and Android; Chromium 49675296701 passed. Promoted ca827b2 to develop. G5 unified APK publication 49675131129 succeeded. Physical phone/real assistant QA remains pending.

G5 candidate run 49663951834 passed Node and Android checks and was promoted to develop. G4 unified release run 49663564106 passed publication; one APK at preview-04a8943c9b6f. Physical device QA remains pending.

Next: verify CI, actual handset and compatible assistant before final acceptance.
G6 candidate CI 49675296636 passed Node (including real loopback TLS fixture) and Android; Chromium 49675296701 passed. Promoted ca827b2 to develop. G5 unified APK publication 49675131129 succeeded. Physical phone/real assistant QA remains pending.
