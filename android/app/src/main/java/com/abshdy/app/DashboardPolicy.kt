package com.abshdy.app

internal enum class AssistantPage(val label: String) {
    HOME("الرئيسية\nHome"), CHAT("محادثة\nChat"), TOOLS("أدوات\nTools"), SETTINGS("إعدادات\nSettings")
}
internal enum class ModelReadiness(val label: String) {
    MISSING("لا يوجد نموذج / No model installed"),
    TEXT_ONLY("نموذج نصي مثبت / Text-only model installed"),
    UNVERIFIED("نموذج مستورد؛ يلزم التحقق من توافقه / Imported; compatibility not verified")
}

internal object DashboardPolicy {
    fun readiness(modelExists: Boolean, knownTextOnly: Boolean): ModelReadiness =
        if (!modelExists) ModelReadiness.MISSING else if (knownTextOnly) ModelReadiness.TEXT_ONLY else ModelReadiness.UNVERIFIED

    fun canOfferVision(modelExists: Boolean, knownTextOnly: Boolean, busy: Boolean): Boolean =
        modelExists && !knownTextOnly && !busy

    fun back(page: AssistantPage): AssistantPage? =
        if (page == AssistantPage.HOME) null else AssistantPage.HOME

    fun compact(page: AssistantPage, imeVisible: Boolean, heightDp: Int): Boolean =
        page == AssistantPage.CHAT && (imeVisible || heightDp < 400)
}
