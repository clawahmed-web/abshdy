package com.abshdy.app
import org.junit.Assert.*
import org.junit.Test
class LocalResponsePolicyTest {
    @Test fun exactGreetings(){
        assertNotNull(LocalResponsePolicy.greeting("Hi!"))
        assertNotNull(LocalResponsePolicy.greeting("هاي"))
        assertNotNull(LocalResponsePolicy.greeting("أهلاً!"))
        assertNotNull(LocalResponsePolicy.greeting("هاى"))
        assertNotNull(LocalResponsePolicy.greeting("السلام   عليكم"))
        assertNotNull(LocalResponsePolicy.greeting("Good morning!"))
        assertNull(LocalResponsePolicy.greeting("Hi, explain gravity"))
        assertNull(LocalResponsePolicy.greeting("السلام عليكم اشرح لي"))
    }
    @Test fun rejectsLoops(){
        assertNull(LocalResponsePolicy.clean(List(20){"مناسب"}.joinToString(" ")))
        assertNull(LocalResponsePolicy.clean("yes indeed yes indeed yes indeed yes indeed"))
        assertEquals("القاهرة عاصمة مصر",LocalResponsePolicy.clean("القاهرة عاصمة مصر"))
        assertNull(LocalResponsePolicy.clean(" "))
    }
}
