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
import android.view.MotionEvent
import kotlin.math.sin

/** Native lightweight vector character; no external media or continuously running animator. */
internal class AssistantAvatarView(context: Context) : View(context) {
    private val paint=Paint(Paint.ANTI_ALIAS_FLAG)
    private var profile=AvatarPolicy.profile(null,null,null,true)
    private var state=AvatarState.IDLE
    private var running=false
    private var layout=AvatarMotionPolicy.layout(null,null,null,true)
    private var reactionUntil=0L
    private var gazeX=0f
    private var gazeY=0f
    private val clearReaction=Runnable { reactionUntil=0L; gazeX=0f; gazeY=0f; invalidate() }
    fun configure(value: AvatarLayout) {
        layout=value
        if(!value.touch)clearInteraction()
        invalidate()
    }
    private fun clearInteraction() {
        removeCallbacks(clearReaction)
        reactionUntil=0L; gazeX=0f; gazeY=0f
    }
    private fun react() {
        if(!layout.touch)return
        reactionUntil=SystemClock.uptimeMillis()+900
        removeCallbacks(clearReaction)
        postDelayed(clearReaction,900)
        invalidate()
    }
    override fun performClick(): Boolean {
        super.performClick()
        react()
        return true
    }
    override fun onTouchEvent(event: MotionEvent): Boolean {
        if(!layout.touch)return super.onTouchEvent(event)
        when(event.actionMasked) {
            MotionEvent.ACTION_DOWN, MotionEvent.ACTION_MOVE -> {
                if(width>0 && height>0) {
                    gazeX=AvatarMotionPolicy.gaze(event.x/width*2f-1f)
                    gazeY=AvatarMotionPolicy.gaze(event.y/height*2f-1f)
                }
                react()
            }
            MotionEvent.ACTION_UP -> { performClick(); return true }
            MotionEvent.ACTION_CANCEL -> { clearInteraction(); invalidate(); return true }
            else -> return false
        }
        return true
    }
    override fun onDetachedFromWindow() {
        clearInteraction()
        super.onDetachedFromWindow()
    }

    fun update(profile: AvatarProfile, state: AvatarState) {
        this.profile=profile; this.state=state
        invalidate()
    }
    fun setForegroundVisible(value: Boolean) { running=value; if(!value)clearInteraction(); invalidate() }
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
        val now=SystemClock.uptimeMillis()
        val pose=AvatarMotionPolicy.pose(state,now,layout.tempo,motion,now<reactionUntil)
        val phase=pose.phase.toDouble()
        val wave=sin(phase).toFloat()
        val accent=profile.accent.rgb or (0xFF shl 24)
        fill(Color.rgb(24,34,49)); canvas.drawCircle(0f,0f,47f,paint)
        stroke(accent,2f)
        canvas.drawCircle(0f,0f,41f+(if(state==AvatarState.LISTENING) wave*2f else 0f),paint)
        if(state==AvatarState.THINKING || state==AvatarState.WORKING) {
            canvas.drawArc(RectF(-46f,-46f,46f,46f),(phase*180/Math.PI).toFloat(),80f,false,paint)
        }
        if(pose.reaction) {
            stroke(accent,2.3f)
            canvas.drawArc(RectF(-48f,-48f,48f,48f),195f,50f,false,paint)
            canvas.drawArc(RectF(-48f,-48f,48f,48f),295f,50f,false,paint)
        }
        canvas.translate(0f,pose.lift)
        canvas.rotate(pose.tilt)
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
        val eyeHeight=pose.eyeHeight
        val dx=gazeX*2f
        val dy=gazeY*2f
        canvas.drawOval(RectF(-17f+dx,-9f-eyeHeight+dy,-7f+dx,-9f+eyeHeight+dy),paint)
        canvas.drawOval(RectF(7f+dx,-9f-eyeHeight+dy,17f+dx,-9f+eyeHeight+dy),paint)
        if(state==AvatarState.THINKING) {
            stroke(Color.rgb(14,23,35),1.8f)
            canvas.drawLine(-18f,-19f,-7f,-16f,paint)
            canvas.drawLine(7f,-16f,18f,-19f,paint)
            fill(Color.rgb(14,23,35))
        }
        if(profile.style==AvatarStyle.CAT) {
            stroke(Color.rgb(14,23,35),1.6f)
            for(i in -1..1) {
                canvas.drawLine(-25f,8f+i*4f,-16f,8f+i*2f,paint)
                canvas.drawLine(16f,8f+i*2f,25f,8f+i*4f,paint)
            }
            fill(Color.rgb(14,23,35))
        }
        when(state) {
            AvatarState.SPEAKING -> canvas.drawOval(RectF(-9f,13f-pose.mouth,9f,13f+pose.mouth),paint)
            AvatarState.LISTENING -> canvas.drawCircle(0f,10f,3f,paint)
            AvatarState.THINKING, AvatarState.WORKING -> {
                for(i in -1..1)canvas.drawCircle(i*8f,11f+(if(motion) sin(phase+i*1.2).toFloat()*2f else 0f),2.4f,paint)
            }
            AvatarState.IDLE -> {
                stroke(Color.rgb(14,23,35),2.6f)
                canvas.drawArc(RectF(-10f,if(pose.reaction)-1f else 1f,10f,17f),15f,150f,false,paint)
            }
        }
        canvas.restore()
        if(motion && isShown && windowVisibility==VISIBLE) postInvalidateDelayed(50)
    }
}
