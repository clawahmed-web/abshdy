package com.abshdy.app

/** Candidate multilingual text model; both old and current models are text-only. */
internal object LocalModelCatalog {
    const val LEGACY_TEXT_FILENAME = "qwen3_0.6b_nothink_q4_block32_ekv1280.litertlm"
    const val LEGACY_BYTES = 347251840L
    const val RECOMMENDED_TEXT_FILENAME = "Qwen3-1.7B_dynamic_wi4b32_afp32.litertlm"
    const val MODEL_FILES_URL = "https://huggingface.co/litert-community/Qwen3-1.7B/tree/87603f0ff3fe74b9b77ed0477edb773b4b596f32"
    const val APPROXIMATE_BYTES = 977184032L
    const val BUNDLED_SHA256 = "2a72330b504a6596d53a2c00923c57173b10f1b83e6a541213ffec08d1fc5de8"
    const val BUNDLED_ASSET = "models/" + RECOMMENDED_TEXT_FILENAME

    fun isTextOnly(fileName: String?): Boolean =
        fileName?.equals(RECOMMENDED_TEXT_FILENAME, ignoreCase = true) == true ||
            fileName?.equals(LEGACY_TEXT_FILENAME, ignoreCase = true) == true

    fun canOfferLegacyUpgrade(fileName: String?, byteCount: Long): Boolean =
        fileName?.equals(LEGACY_TEXT_FILENAME, ignoreCase = true) == true && byteCount == LEGACY_BYTES
}
