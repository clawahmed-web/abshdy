# Inserted PATCH-068-D3A — bundled default text model and Send setup

Owner requests a usable bundled model instead of manually importing it. Android preview CI downloads pinned Apache-2.0 Qwen3-0.6B INT4 no-think LiteRT-LM (347,251,840 bytes), verifies size and SHA-256, includes attribution/license, and verifies the packaged bytes. No weights committed; no app INTERNET permission. On first launch the app streams the included model into private storage, checks hash and size, preserves existing models and explicit deletion, and reports progress. Setup remains actionable without a model; lean builds route to import. Two JVM test groups for verified copy and rejection of malformed/cancelled copies. Device inference and release pending.

Source: https://huggingface.co/litert-community/Qwen3-0.6B-int4/blob/6aa2daf8aba4aa456797fb8040b36a3948bcfda7/qwen3_0.6b_nothink_q4_block32_ekv1280.litertlm
SHA256: 2df6821ec12702dafd33915e7a1a1adc7c4b053f3672fd9555dfaf3a114c4139

The bundled model supports text only, not vision. APK estimated around 397 MB, with additional 347 MB for extracted model. No device inference test yet. Next: verify APK and actual chat; continue D4 UI before E.
