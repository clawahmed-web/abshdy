package com.abshdy.app

internal object ChatTransferPolicy {
    const val FORMAT="abshdy-chat-v1"
    const val MAX_BYTES=1500000
    fun valid(messages:List<Pair<String,String>>):Boolean =
        messages.size in 1..40 && messages.all { (role,text)->
            role in listOf("user","assistant") && text.isNotBlank() && text.length<=6000 &&
            text.none { it.code in 0..8 || it.code in 11..12 || it.code in 14..31 || it.code==127 }
        }
    // Only identical histories or exact prefix extensions can merge without loss.
    fun merge(current:List<Pair<String,String>>,incoming:List<Pair<String,String>>):List<Pair<String,String>>? {
        if(!valid(incoming) || (current.isNotEmpty() && !valid(current)))return null
        if(current.size<=incoming.size && incoming.take(current.size)==current)return incoming.toList()
        if(incoming.size<=current.size && current.take(incoming.size)==incoming)return current.toList()
        return null
    }
    fun readBounded(input:java.io.InputStream,limit:Int=MAX_BYTES):ByteArray {
        require(limit in 1..MAX_BYTES) { "Transfer byte limit must be between 1 and MAX_BYTES" }
        val out=java.io.ByteArrayOutputStream()
        val buffer=ByteArray(8192)
        while(true){
            val n=input.read(buffer)
            if(n<0)break
            if(n==0) {
                // Some InputStreams may temporarily return zero for a non-empty buffer.
                // Fall back to a single-byte read so the loop cannot spin forever.
                val one=input.read()
                if(one<0)break
                require(out.size()<limit)
                out.write(one)
                continue
            }
            require(out.size()+n<=limit)
            out.write(buffer,0,n)
        }
        return out.toByteArray()
    }
}
