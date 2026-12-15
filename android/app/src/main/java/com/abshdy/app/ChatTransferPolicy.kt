package com.abshdy.app

internal object ChatTransferPolicy {
    const val FORMAT="abshdy-chat-v1"
    const val MAX_BYTES=1500000
    fun valid(messages:List<Pair<String,String>>):Boolean =
        messages.size in 1..40 && messages.all { (role,text)->
            role in listOf("user","assistant") && text.isNotBlank() && text.length<=6000 &&
            text.none { it.code in 0..8 || it.code in 11..12 || it.code in 14..31 || it.code==127 }
        }
    fun readBounded(input:java.io.InputStream):ByteArray {
        val out=java.io.ByteArrayOutputStream()
        val buffer=ByteArray(8192)
        while(true){
            val n=input.read(buffer)
            if(n<0)break
            if(n==0)continue
            require(out.size()+n<=MAX_BYTES)
            out.write(buffer,0,n)
        }
        return out.toByteArray()
    }
}
