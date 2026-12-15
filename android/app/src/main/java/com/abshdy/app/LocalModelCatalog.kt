package com.abshdy.app

/** A small text-model suggestion for first-device testing; not a vision model. */
internal object LocalModelCatalog {
    const val RECOMMENDED_TEXT_FILENAME =
        "qwen3_0.6b_nothink_q4_block32_ekv1280.litertlm"
    const val MODEL_FILES_URL =
        "https://huggingface.co/litert-community/Qwen3-0.6B-int4/tree/main"
    const val APPROXIMATE_BYTES = 347251840L
    const val BUNDLED_SHA256 = "2df6821ec12702dafd33915e7a1a1adc7c4b053f3672fd9555dfaf3a114c4139"
    const val BUNDLED_ASSET = "models/" + RECOMMENDED_TEXT_FILENAME

    fun isTextOnly(fileName: String?): Boolean =
        fileName?.equals(RECOMMENDED_TEXT_FILENAME, ignoreCase = true) == true
}
