package com.abshdy.app

/** Pinned text-only models; the larger recommendation is tested as a separate file, not embedded in the APK. */
internal object LocalModelCatalog {
    const val LEGACY_TEXT_FILENAME = "qwen3_0.6b_nothink_q4_block32_ekv1280.litertlm"
    const val LEGACY_BYTES = 347251840L

    const val BUNDLED_TEXT_FILENAME = "Qwen3-1.7B_dynamic_wi4b32_afp32.litertlm"
    const val BUNDLED_BYTES = 977184032L
    const val BUNDLED_SHA256 = "2a72330b504a6596d53a2c00923c57173b10f1b83e6a541213ffec08d1fc5de8"
    const val BUNDLED_ASSET = "models/" + BUNDLED_TEXT_FILENAME

    const val RECOMMENDED_TEXT_FILENAME = "qwen3_4b_mixed_int4.litertlm"
    const val MODEL_FILES_URL = "https://huggingface.co/litert-community/Qwen3-4B/tree/17e74750b75b955e7f7efadecb0f145d73015ff5"
    const val MODEL_REVISION = "17e74750b75b955e7f7efadecb0f145d73015ff5"
    const val RECOMMENDED_BYTES = 2659057664L
    const val RECOMMENDED_SHA256 = "f0794bc77efeaaf4f7af815f04c483b19b8f2ae4a102cef1b7b760a25848a18e"
    const val RECOMMENDED_MIN_FREE_BYTES = RECOMMENDED_BYTES + 128L * 1024L * 1024L

    fun isTextOnly(fileName: String?): Boolean =
        fileName?.equals(RECOMMENDED_TEXT_FILENAME, ignoreCase = true) == true ||
            fileName?.equals(BUNDLED_TEXT_FILENAME, ignoreCase = true) == true ||
            fileName?.equals(LEGACY_TEXT_FILENAME, ignoreCase = true) == true

    fun canOfferLegacyUpgrade(fileName: String?, byteCount: Long): Boolean =
        fileName?.equals(LEGACY_TEXT_FILENAME, ignoreCase = true) == true && byteCount == LEGACY_BYTES

    /** User-facing setup facts; installed offline voices are reported independently of the text model. */
    fun recommendedSetupMessage(arabicVoice: String, englishVoice: String): String =
        "النموذج المقترح Qwen3-4B INT4 للمحادثة النصية فقط.\n" +
            "حجم الملف المتوقع: 2.66 GB. اترك مساحة حرة لا تقل عن نحو 2.8 GB أثناء الاستيراد.\n" +
            "SHA-256: $RECOMMENDED_SHA256\n" +
            "الصوت لا يأتي مع النموذج؛ يعتمد على أصوات Android المحلية المثبتة.\n" +
            "Offline TTS Arabic: $arabicVoice\n" +
            "Offline TTS English: $englishVoice\n\n" +
            "بعد الاستيراد والتحقق يعمل النموذج محليًا دون إرسال المحادثات إلى خادم. النموذج لا يدعم الصور أو OCR.\n\n" +
            "Qwen3-4B INT4 is text-only and does not support images or OCR. Keep at least about 2.8 GB free during import. Verify the SHA-256 before use. " +
            "Offline speech voices are supplied separately by Android; this model does not include speech.\n" +
            "The model is intended for on-device inference; no chat content is uploaded by this local path."
}
