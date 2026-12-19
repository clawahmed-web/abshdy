package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test

class LocalModelCatalogTest {
    @Test fun recognizesAllSupportedTextOnlyModelsCaseInsensitively() {
        for (name in listOf(
            LocalModelCatalog.RECOMMENDED_TEXT_FILENAME,
            LocalModelCatalog.PREVIOUS_TEXT_FILENAME,
            LocalModelCatalog.LEGACY_TEXT_FILENAME
        )) {
            assertTrue(LocalModelCatalog.isTextOnly(name))
            assertTrue(LocalModelCatalog.isTextOnly(name.uppercase()))
        }
        assertFalse(LocalModelCatalog.isTextOnly(null))
        assertFalse(LocalModelCatalog.isTextOnly("another-model.litertlm"))
    }

    @Test fun onlyOffersUpgradeForExactKnownModelNameAndSizePairs() {
        assertTrue(LocalModelCatalog.canOfferLegacyUpgrade(LocalModelCatalog.LEGACY_TEXT_FILENAME, LocalModelCatalog.LEGACY_BYTES))
        assertTrue(LocalModelCatalog.canOfferLegacyUpgrade(LocalModelCatalog.PREVIOUS_TEXT_FILENAME, LocalModelCatalog.PREVIOUS_BYTES))
        assertFalse(LocalModelCatalog.canOfferLegacyUpgrade(LocalModelCatalog.LEGACY_TEXT_FILENAME, 123))
        assertFalse(LocalModelCatalog.canOfferLegacyUpgrade(LocalModelCatalog.PREVIOUS_TEXT_FILENAME, LocalModelCatalog.PREVIOUS_BYTES - 1))
        assertFalse(LocalModelCatalog.canOfferLegacyUpgrade("custom.litertlm", LocalModelCatalog.LEGACY_BYTES))
        assertFalse(LocalModelCatalog.canOfferLegacyUpgrade(LocalModelCatalog.RECOMMENDED_TEXT_FILENAME, LocalModelCatalog.APPROXIMATE_BYTES))
    }

    @Test fun pinnedRecommendationHasValidIntegrityMetadataAndFitsImportLimit() {
        assertTrue(LocalModelCatalog.MODEL_FILES_URL.startsWith("https://huggingface.co/"))
        assertEquals(40, LocalModelCatalog.MODEL_REVISION.length)
        assertTrue(LocalModelCatalog.BUNDLED_SHA256.matches(Regex("[0-9a-f]{64}")))
        assertEquals(2659057664L, LocalModelCatalog.APPROXIMATE_BYTES)
        assertTrue(LocalModelCatalog.MIN_FREE_BYTES > LocalModelCatalog.APPROXIMATE_BYTES)
        assertTrue(LocalModelCatalog.APPROXIMATE_BYTES in 1..(4L * 1024L * 1024L * 1024L))
    }
}
