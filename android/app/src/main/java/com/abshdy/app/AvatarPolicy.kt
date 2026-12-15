package com.abshdy.app

internal enum class AvatarState(val label: String) {
    IDLE("جاهز / Ready"), LISTENING("بيسمعك / Listening"),
    THINKING("بيفكر / Thinking"), SPEAKING("بيتكلم / Speaking"),
    WORKING("جارٍ العمل / Working")
}
internal enum class AvatarStyle { ROBOT, ORB, FOX, CAT, TURTLE }
internal enum class AvatarAccent(val rgb: Int) { TEAL(0x72D9D1), BLUE(0x82B5FF), VIOLET(0xC2A4FF), AMBER(0xF7CD79) }

internal data class AvatarProfile(val name: String, val style: AvatarStyle, val accent: AvatarAccent, val motion: Boolean)

internal object AvatarPolicy {
    fun profile(name: String?, style: String?, accent: String?, motion: Boolean): AvatarProfile {
        val clean = name.orEmpty().filterNot { it.isISOControl() || Character.getType(it) == Character.FORMAT.toInt() }.trim()
        val bounded = clean.take(32).let { if (it.lastOrNull()?.isHighSurrogate() == true) it.dropLast(1) else it }
        return AvatarProfile(bounded.ifBlank { "Abshdy" },
            AvatarStyle.values().firstOrNull { it.name == style } ?: AvatarStyle.ROBOT,
            AvatarAccent.values().firstOrNull { it.name == accent } ?: AvatarAccent.TEAL, motion)
    }
    fun state(busy: Boolean, inference: Boolean, voice: AvatarState): AvatarState =
        if (busy) { if (inference) AvatarState.THINKING else AvatarState.WORKING }
        else if (voice == AvatarState.LISTENING || voice == AvatarState.SPEAKING) voice else AvatarState.IDLE
}

/** Ignore callbacks from stopped/replaced utterance queues. Access on main thread only. */
internal class UtteranceSession {
    private var sequence = 0L
    private var prefix: String? = null
    private var lastId: String? = null
    fun begin(count: Int): List<String> {
        require(count > 0)
        val key = "abshdy-${++sequence}-"
        prefix = key
        return (0 until count).map { key+it }.also { lastId = it.last() }
    }
    fun accepts(id: String?) = id != null && prefix?.let { id.startsWith(it) } == true
    fun isLast(id: String?) = accepts(id) && id == lastId
    fun clear() { prefix = null; lastId = null }
}
