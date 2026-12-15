package com.abshdy.app

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.os.SystemClock
import android.view.View
import kotlin.math.sin

/** Native lightweight vector character; no external media or continuously running animator. */
internal class AssistantAvatarView(context: Context) : View(context) {
    private val paint=Paint(Paint.ANTI_ALIAS_FLAG)
    private var profile=AvatarPolicy.profile(null,null,null,true)
    private var state=AvatarState.IDLE
    private var running=false

    fun update(profile: AvatarProfile, state: AvatarState) {
        this.profile=profile; this.state=state
        invalidate()
    }
    fun setForegroundVisible(value: Boolean) { running=value; invalidate() }
    private fun fill(color: Int) { paint.style=Paint.Style.FILL; paint.color=color }
    private fun stroke(color: Int, width: Float) { paint.style=Paint.Style.STROKE; paint.color=color; paint.strokeWidth=width; paint.strokeCap=Paint.Cap.ROUND }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val scale=minOf(width,height)/100f
        if(scale<=0f)return
        canvas.save()
        canvas.translate(width/2f,height/2f)
        canvas.scale(scale,scale)
        val motion=running && profile.motion && (android.os.Build.VERSION.SDK_INT<26 || ValueAnimator.areAnimatorsEnabled())
        val phase=if(motion) (SystemClock.uptimeMillis()%2400)/2400.0*2*Math.PI else 0.0
        val wave=sin(phase).toFloat()
        val accent=profile.accent.rgb or (0xFF shl 24)
        fill(Color.rgb(24,34,49)); canvas.drawCircle(0f,0f,47f,paint)
        stroke(accent,2f)
        canvas.drawCircle(0f,0f,41f+(if(state==AvatarState.LISTENING) wave*2f else 0f),paint)
        if(state==AvatarState.THINKING || state==AvatarState.WORKING) {
            canvas.drawArc(RectF(-46f,-46f,46f,46f),(phase*180/Math.PI).toFloat(),80f,false,paint)
        }
        canvas.translate(0f,if(state==AvatarState.IDLE) wave*1.3f else 0f)
        fill(accent)
        when(profile.style) {
            AvatarStyle.ROBOT -> canvas.drawRoundRect(RectF(-30f,-25f,30f,25f),12f,12f,paint)
            AvatarStyle.ORB -> canvas.drawCircle(0f,0f,29f,paint)
            AvatarStyle.FOX -> {
                val ears=Path().apply {
                    moveTo(-27f,-8f); lineTo(-30f,-36f); lineTo(-10f,-22f)
                    lineTo(10f,-22f); lineTo(30f,-36f); lineTo(27f,-8f); close()
                }
                canvas.drawPath(ears,paint); canvas.drawOval(RectF(-30f,-24f,30f,28f),paint)
            }
            AvatarStyle.CAT -> {
                val ears=Path().apply {
                    moveTo(-30f,-10f); lineTo(-29f,-36f); lineTo(-8f,-22f)
                    lineTo(8f,-22f); lineTo(29f,-36f); lineTo(30f,-10f); close()
                }
                canvas.drawPath(ears,paint)
                canvas.drawOval(RectF(-31f,-25f,31f,28f),paint)
            }
            AvatarStyle.TURTLE -> {
                canvas.drawOval(RectF(-36f,-28f,36f,30f),paint)
                fill(Color.rgb(38,67,64))
                canvas.drawOval(RectF(-31f,-23f,31f,25f),paint)
                fill(accent)
                canvas.drawOval(RectF(-25f,-23f,25f,26f),paint)
            }
        }
        fill(Color.rgb(14,23,35))
        val eyeHeight=if(motion && state==AvatarState.IDLE && phase>5.95) 1f else 5f
        canvas.drawOval(RectF(-17f,-9f-eyeHeight,-7f,-9f+eyeHeight),paint)
        canvas.drawOval(RectF(7f,-9f-eyeHeight,17f,-9f+eyeHeight),paint)
        if(profile.style==AvatarStyle.CAT) {
            stroke(Color.rgb(14,23,35),1.6f)
            for(i in -1..1) {
                canvas.drawLine(-25f,8f+i*4f,-16f,8f+i*2f,paint)
                canvas.drawLine(16f,8f+i*2f,25f,8f+i*4f,paint)
            }
            fill(Color.rgb(14,23,35))
        }
        when(state) {
            AvatarState.SPEAKING -> canvas.drawOval(RectF(-9f,7f,9f,12f+6f*(wave+1)),paint)
            AvatarState.LISTENING -> canvas.drawCircle(0f,10f,3f,paint)
            AvatarState.THINKING, AvatarState.WORKING -> {
                for(i in -1..1)canvas.drawCircle(i*8f,11f+(if(motion) sin(phase+i*1.2).toFloat()*2f else 0f),2.4f,paint)
            }
            AvatarState.IDLE -> {
                stroke(Color.rgb(14,23,35),2.6f)
                canvas.drawArc(RectF(-10f,1f,10f,17f),15f,150f,false,paint)
            }
        }
        canvas.restore()
        if(motion && isShown && windowVisibility==VISIBLE) postInvalidateDelayed(50)
    }
}
