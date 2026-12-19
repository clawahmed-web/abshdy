package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test

class LocalModelCatalogTest {
    @Test fun recognizesAllSupportedTextOnlyModelsCaseInsensitively() {
        for (name in listOf(
            LocalModelCatalog.RECOMMENDED_TEXT_FILENAME,
            LocalModelCatalog.BUNDLED_TEXT_FILENAME,
            LocalModelCatalog.LEGACY_TEXT_FILENAME
        )) {
            assertTrue(LocalModelCatalog.isTextOnly(name))
            assertTrue(LocalModelCatalog.isTextOnly(name.uppercase()))
        }
        assertFalse(LocalModelCatalog.isTextOnly(null))
        assertFalse(LocalModelCatalog.isTextOnly("another-model.litertlm"))
    }

    @Test fun onlyOffersBundledUpgradeForExactLegacyModelNameAndSize() {
        assertTrue(LocalModelCatalog.canOfferLegacyUpgrade(LocalModelCatalog.LEGACY_TEXT_FILENAME, LocalModelCatalog.LEGACY_BYTES))
        assertFalse(LocalModelCatalog.canOfferLegacyUpgrade(LocalModelCatalog.LEGACY_TEXT_FILENAME, 123))
        assertFalse(LocalModelCatalog.canOfferLegacyUpgrade(LocalModelCatalog.BUNDLED_TEXT_FILENAME, LocalModelCatalog.BUNDLED_BYTES))
        assertFalse(LocalModelCatalog.canOfferLegacyUpgrade(LocalModelCatalog.RECOMMENDED_TEXT_FILENAME, LocalModelCatalog.RECOMMENDED_BYTES))
        assertFalse(LocalModelCatalog.canOfferLegacyUpgrade("custom.litertlm", LocalModelCatalog.LEGACY_BYTES))
    }

    @Test fun pinnedBundledAndRecommendedModelsHaveSeparateIntegrityMetadata() {
        assertTrue(LocalModelCatalog.MODEL_FILES_URL.startsWith("https://huggingface.co/"))
        assertEquals(40, LocalModelCatalog.MODEL_REVISION.length)
        assertTrue(LocalModelCatalog.BUNDLED_SHA256.matches(Regex("[0-9a-f]{64}")))
        assertTrue(LocalModelCatalog.RECOMMENDED_SHA256.matches(Regex("[0-9a-f]{64}")))
        assertEquals(977184032L, LocalModelCatalog.BUNDLED_BYTES)
        assertEquals(2659057664L, LocalModelCatalog.RECOMMENDED_BYTES)
        assertTrue(LocalModelCatalog.RECOMMENDED_MIN_FREE_BYTES > LocalModelCatalog.RECOMMENDED_BYTES)
        assertTrue(LocalModelCatalog.RECOMMENDED_BYTES in 1..(4L * 1024L * 1024L * 1024L))
    }
}
