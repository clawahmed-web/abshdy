package com.abshdy.app

import kotlin.math.PI
import kotlin.math.sin

internal enum class AvatarSize(val dp: Int) { SMALL(52), NORMAL(68), LARGE(92) }
internal enum class AvatarPlacement { LEFT, RIGHT, CENTER }
internal enum class AvatarTempo(val multiplier: Double) { GENTLE(0.65), NORMAL(1.0), LIVELY(1.5) }
internal data class AvatarLayout(val size: AvatarSize, val placement: AvatarPlacement, val tempo: AvatarTempo, val touch: Boolean)
internal data class AvatarPose(val phase: Float, val lift: Float, val tilt: Float, val eyeHeight: Float, val mouth: Float, val reaction: Boolean)

internal object AvatarMotionPolicy {
    fun layout(size: String?, placement: String?, tempo: String?, touch: Boolean) = AvatarLayout(
        AvatarSize.values().firstOrNull { it.name==size } ?: AvatarSize.NORMAL,
        AvatarPlacement.values().firstOrNull { it.name==placement } ?: AvatarPlacement.LEFT,
        AvatarTempo.values().firstOrNull { it.name==tempo } ?: AvatarTempo.NORMAL, touch)
    fun sizeDp(layout: AvatarLayout, widthDp: Int, heightDp: Int): Int {
        val cap=if(widthDp<360 || heightDp<440) 52 else if(widthDp<440) 68 else 92
        return minOf(layout.size.dp,cap)
    }
    fun placement(layout: AvatarLayout, heightDp: Int): AvatarPlacement =
        if(heightDp<440 && layout.placement==AvatarPlacement.CENTER) AvatarPlacement.LEFT else layout.placement
    fun gaze(value: Float): Float = if(value.isFinite())value.coerceIn(-1f,1f) else 0f
    fun pose(state: AvatarState, elapsed: Long, tempo: AvatarTempo, animate: Boolean, reaction: Boolean): AvatarPose {
        val time=elapsed.coerceAtLeast(0L)
        val phase=if(animate)((time%12000L)/2400.0*tempo.multiplier*2*PI).toFloat() else 0f
        val wave=sin(phase)
        val blink=animate && time%3700L>=3550L
        val eyes=if(blink)0.8f else when(state) {
            AvatarState.LISTENING -> 6.5f
            AvatarState.THINKING -> 3.5f
            AvatarState.WORKING -> 4f
            else -> 5f
        }
        val lift=if(animate)when {
            reaction -> -2f-2f*wave
            state==AvatarState.IDLE -> 1.6f*wave
            state==AvatarState.LISTENING -> 1.2f*wave
            else -> 0f
        } else 0f
        val tilt=if(animate && (reaction || state==AvatarState.LISTENING)) 3f*wave else 0f
        val mouth=if(state==AvatarState.SPEAKING) if(animate) 7f+4f*sin(phase*3f) else 7f else 0f
        return AvatarPose(phase,lift,tilt,eyes,mouth,reaction)
    }
}
