package com.abshdy.app

/** A small text-model suggestion for first-device testing; not a vision model. */
internal object LocalModelCatalog {
    const val RECOMMENDED_TEXT_FILENAME =
        "qwen3_0.6b_nothink_q4_block32_ekv1280.litertlm"
    const val MODEL_FILES_URL =
        "https://huggingface.co/litert-community/Qwen3-0.6B-int4/tree/main"
    const val APPROXIMATE_BYTES = 347L * 1024L * 1024L

    fun isTextOnly(fileName: String?): Boolean =
        fileName?.equals(RECOMMENDED_TEXT_FILENAME, ignoreCase = true) == true
}
