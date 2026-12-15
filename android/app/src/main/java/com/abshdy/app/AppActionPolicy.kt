package com.abshdy.app

internal enum class AppAction(val label:String) {
    SMS("مسودة رسالة / SMS draft"),
    EMAIL("مسودة بريد / Email draft"),
    CALENDAR("موعد في التقويم / Calendar event"),
    MAP("بحث في الخرائط / Map search")
}
internal data class AppActionDraft(val action:AppAction,val target:String,val text:String)
internal object AppActionPolicy {
    fun allowed(action:AppAction, appLaunch:Boolean, sharing:Boolean, granted:Set<AppAction>):Boolean =
        appLaunch && action in granted && (action==AppAction.MAP || sharing)
    private fun clean(raw:String,max:Int,multiline:Boolean=false):String? {
        val value=raw.trim()
        return value.takeIf { it.length in 1..max && it.none { c->
            (c.isISOControl() && !(multiline && (c=='\n' || c=='\t'))) || Character.getType(c)==Character.FORMAT.toInt()
        } }
    }
    fun draft(action:AppAction,target:String,text:String):AppActionDraft? = when(action) {
        AppAction.SMS -> {
            val number=IntegrationSettingsPolicy.dialNumber(target)
            val body=clean(text,1000,true)
            if(number!=null && body!=null)AppActionDraft(action,number,body) else null
        }
        AppAction.EMAIL -> {
            val address=clean(target,254)?.takeIf { it.matches(Regex("[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)+")) }
            val body=clean(text,1000,true)
            if(address!=null && body!=null)AppActionDraft(action,address,body) else null
        }
        AppAction.CALENDAR -> {
            val title=clean(target,120)
            val notes=if(text.isBlank())"" else clean(text,500,true)
            if(title!=null && notes!=null)AppActionDraft(action,title,notes) else null
        }
        AppAction.MAP -> {
            val query=clean(target,200)
            if(query!=null && text.isBlank())AppActionDraft(action,query,"") else null
        }
    }
    // Never accept arbitrary action names, URIs or commands from model or peer replies.
    fun auditLine(action:AppAction,launched:Boolean,at:Long):String =
        at.toString()+"|"+action.name+"|"+if(launched)"HANDED_OFF" else "UNAVAILABLE"
    fun auditRows(existing:String,next:String):String =
        (existing.lineSequence().filter { validAudit(it) }.toList()+listOf(next).filter { validAudit(it) })
            .takeLast(30).joinToString("\n")
    private fun validAudit(row:String):Boolean =
        row.matches(Regex("[0-9]{1,19}\\|(SMS|EMAIL|CALENDAR|MAP)\\|(HANDED_OFF|UNAVAILABLE)"))
}
