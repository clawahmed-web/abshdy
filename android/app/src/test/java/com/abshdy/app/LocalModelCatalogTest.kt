package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test

class LocalModelCatalogTest {
    @Test fun recognizesTheRecommendedTextOnlyModelCaseInsensitively() {
        assertTrue(LocalModelCatalog.isTextOnly(LocalModelCatalog.RECOMMENDED_TEXT_FILENAME))
        assertTrue(LocalModelCatalog.isTextOnly(LocalModelCatalog.RECOMMENDED_TEXT_FILENAME.uppercase()))
        assertFalse(LocalModelCatalog.isTextOnly(null))
        assertFalse(LocalModelCatalog.isTextOnly("another-model.litertlm"))
    }

    @Test fun recognizesLegacyTextAndOnlyOffersKnownLegacyUpgrade() {
        assertTrue(LocalModelCatalog.isTextOnly(LocalModelCatalog.LEGACY_TEXT_FILENAME))
        assertTrue(LocalModelCatalog.canOfferLegacyUpgrade(LocalModelCatalog.LEGACY_TEXT_FILENAME,LocalModelCatalog.LEGACY_BYTES))
        assertFalse(LocalModelCatalog.canOfferLegacyUpgrade(LocalModelCatalog.LEGACY_TEXT_FILENAME,123))
        assertFalse(LocalModelCatalog.canOfferLegacyUpgrade("custom.litertlm",LocalModelCatalog.LEGACY_BYTES))
        assertFalse(LocalModelCatalog.canOfferLegacyUpgrade(LocalModelCatalog.RECOMMENDED_TEXT_FILENAME,LocalModelCatalog.APPROXIMATE_BYTES))
    }

    @Test fun recommendationHasAnOfficialFilesPageAndFitsTheImportLimit() {
        assertTrue(LocalModelCatalog.MODEL_FILES_URL.startsWith("https://huggingface.co/"))
        assertTrue(LocalModelCatalog.APPROXIMATE_BYTES in 1..(4L * 1024L * 1024L * 1024L))
    }
}
