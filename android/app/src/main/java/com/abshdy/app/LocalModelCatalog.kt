package com.abshdy.app

/** Pinned text-only LiteRT-LM catalog. Model changes are explicit and hash-verified. */
internal object LocalModelCatalog {
    const val LEGACY_TEXT_FILENAME = "qwen3_0.6b_nothink_q4_block32_ekv1280.litertlm"
    const val LEGACY_BYTES = 347251840L
    const val PREVIOUS_TEXT_FILENAME = "Qwen3-1.7B_dynamic_wi4b32_afp32.litertlm"
    const val PREVIOUS_BYTES = 977184032L
    const val RECOMMENDED_TEXT_FILENAME = "qwen3_4b_mixed_int4.litertlm"
    const val MODEL_FILES_URL = "https://huggingface.co/litert-community/Qwen3-4B/tree/17e74750b75b955e7f7efadecb0f145d73015ff5"
    const val MODEL_REVISION = "17e74750b75b955e7f7efadecb0f145d73015ff5"
    const val APPROXIMATE_BYTES = 2659057664L
    const val BUNDLED_SHA256 = "f0794bc77efeaaf4f7af815f04c483b19b8f2ae4a102cef1b7b760a25848a18e"
    const val MIN_FREE_BYTES = APPROXIMATE_BYTES + 128L * 1024L * 1024L
    const val BUNDLED_ASSET = "models/" + RECOMMENDED_TEXT_FILENAME

    fun isTextOnly(fileName: String?): Boolean =
        fileName?.equals(RECOMMENDED_TEXT_FILENAME, ignoreCase = true) == true ||
            fileName?.equals(PREVIOUS_TEXT_FILENAME, ignoreCase = true) == true ||
            fileName?.equals(LEGACY_TEXT_FILENAME, ignoreCase = true) == true

    fun canOfferLegacyUpgrade(fileName: String?, byteCount: Long): Boolean =
        (fileName?.equals(LEGACY_TEXT_FILENAME, ignoreCase = true) == true && byteCount == LEGACY_BYTES) ||
            (fileName?.equals(PREVIOUS_TEXT_FILENAME, ignoreCase = true) == true && byteCount == PREVIOUS_BYTES)
}
