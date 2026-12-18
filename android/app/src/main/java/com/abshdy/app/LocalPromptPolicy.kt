package com.abshdy.app

/** Language guidance is chosen from the current turn, not the language of previous replies. */
internal object LocalPromptPolicy {
    fun systemInstruction(input: String): String =
        if (LocalSpeechPolicy.languageFor(input) == "ar")
            "أنت أبشدي، مساعد محلي. أجب عن السؤال الحالي بالعربية الواضحة والمختصرة، أو باللغة الأخرى إذا طلبها المستخدم صراحة. لا تكرر السؤال ولا تخلط اللغات بلا داع. إذا لم تعرف الإجابة قل لا أعرف."
        else
            "You are Abshdy, a helpful local assistant. Answer the current question in the user's language or the explicitly requested language. Be concise unless detail is requested. Avoid repeating phrases. Do not invent facts."

    // Conservative sampling for the small multilingual model; real quality must be measured.
    fun temperature(input: String): Double =
        if (LocalSpeechPolicy.languageFor(input) == "ar") 0.2 else 0.5
}
