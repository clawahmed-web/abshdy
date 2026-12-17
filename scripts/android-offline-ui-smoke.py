#!/usr/bin/env python3
"""Fresh emulator-only smoke: offline greeting, speech capability, model and history."""
import os,re,subprocess,sys,time,xml.etree.ElementTree as ET
from pathlib import Path
ADB=os.environ.get("ADB","adb")
PKG="com.abshdy.app"
def adb(*args,timeout=45):
    return subprocess.check_output([ADB,*args],text=True,timeout=timeout).strip()
def nodes():
    adb("shell","uiautomator","dump","/sdcard/abshdy-smoke.xml")
    return [n.attrib for n in ET.fromstring(adb("shell","cat","/sdcard/abshdy-smoke.xml")).iter("node")]
def wait_node(predicate,timeout=45,label="element"):
    end=time.monotonic()+timeout
    last=[]
    while time.monotonic()<end:
        try:
            last=nodes()
            for n in last:
                if predicate(n): return n
        except (subprocess.SubprocessError,ET.ParseError): pass
        time.sleep(1)
    print("FAIL",label,"last UI:",[(n.get("text"),n.get("content-desc"),n.get("enabled")) for n in last if n.get("text") or n.get("content-desc")],flush=True)
    raise AssertionError("Expected UI element not found: "+label)
def click(n):
    x1,y1,x2,y2=map(int,re.findall(r"\d+",n["bounds"]))
    adb("shell","input","tap",str((x1+x2)//2),str((y1+y2)//2))
def button(desc):
    return wait_node(lambda n:n.get("content-desc")==desc and n.get("enabled")=="true",label=desc)
def nav(label):
    click(wait_node(lambda n:n.get("content-desc","").endswith(label) or n.get("text","").endswith(label),label=label))
def text_has(value,timeout=45):
    return wait_node(lambda n:value in n.get("text",""),timeout,label=value)
def voice_check():
    nav("Settings")
    click(text_has("Test offline voice"))
    click(text_has("English"))
    result=wait_node(lambda n:any(x in n.get("text","") for x in ("Offline speech completed","No installed offline voice","Local TTS not ready","Local speech timed out","Offline speech failed","Local speech unavailable","Local speech request failed")),75,label="TTS terminal outcome").get("text","")
    if "Offline speech completed" in result:
        print("PASS: English offline TTS completion callback; acoustic quality unverified",flush=True)
    elif "No installed offline voice" in result or "Local TTS not ready" in result:
        print("UNVERIFIED: emulator lacks ready offline English voice:",result,flush=True)
    else:
        raise AssertionError("TTS returned failure: "+result)
    nav("Chat")
def dump_failure():
    Path("smoke-evidence").mkdir(exist_ok=True)
    try: Path("smoke-evidence/ui.xml").write_text(adb("shell","cat","/sdcard/abshdy-smoke.xml"),encoding="utf8")
    except Exception: pass
    try: Path("smoke-evidence/logcat.txt").write_text(adb("logcat","-d","-v","threadtime",timeout=20),encoding="utf8")
    except Exception: pass
    try:
        with open("smoke-evidence/screen.png","wb") as out: subprocess.run([ADB,"exec-out","screencap","-p"],stdout=out,timeout=15,check=True)
    except Exception: pass
    try: print(adb("logcat","-d","-s","AbshdyRuntime:V","AndroidRuntime:E",timeout=20),flush=True)
    except Exception: pass
if adb("shell","getprop","ro.kernel.qemu")!="1":
    raise SystemExit("Refusing to clear data or change network on a non-emulator.")
adb("install","-r",sys.argv[1],timeout=120)
adb("shell","pm","clear",PKG)
adb("logcat","-c")
adb("shell","svc","wifi","disable")
adb("shell","svc","data","disable")
try:
    adb("shell","am","start","-W","-n",PKG+"/.LocalChatActivity")
    nav("Chat")
    click(button("Chat input"))
    adb("shell","input","text","Hi")
    click(button("Chat send"))
    text_has("Hello! How can I help?",15)
    print("PASS: offline fresh greeting",flush=True)
    adb("shell","input","keyevent","111")
    voice_check()
    click(button("Chat input"))
    adb("shell","input","text","What%sis%s2%splus%s2?")
    click(button("Chat send"))
    end=time.monotonic()+300
    resent=False
    while time.monotonic()<end:
        ui=nodes()
        texts=[n.get("text","") for n in ui]
        if any("Local response complete" in x for x in texts): break
        if any(any(k in x for k in ("Model failed","Model decode failed","Invalid or repetitive response","Model response timed out","Runtime deadline exceeded","Insufficient memory","Incompatible runtime","Repetitive or oversized response stopped","تعذر تجهيز النموذج المرفق")) for x in texts):
            raise AssertionError("Model returned terminal failure: "+" | ".join(x for x in texts if x))
        if not resent and any("Text model ready to try" in x for x in texts):
            send=next((n for n in ui if n.get("content-desc")=="Chat send" and n.get("enabled")=="true"),None)
            if send:
                click(send);resent=True
        time.sleep(1)
    else: raise AssertionError("Model did not complete within test deadline")
    wait_node(lambda n:re.search(r"(?<!\d)4(?!\d)",n.get("text","")) is not None and "What is 2 plus 2" not in n.get("text","") and n.get("package")==PKG,15,label="arithmetic answer")
    print("PASS: actual bundled model offline response",flush=True)
    click(button("Chat input"))
    adb("shell","input","text","What%sis%s3%splus%s4?")
    click(button("Chat send"))
    text_has("What is 3 plus 4?",15)
    text_has("Local response complete",190)
    wait_node(lambda n:re.search(r"(?<!\d)7(?!\d)",n.get("text","")) is not None and "What is 3 plus 4" not in n.get("text","") and n.get("package")==PKG,15,label="second arithmetic answer")
    print("PASS: second bundled model offline turn",flush=True)
    adb("shell","am","force-stop",PKG)
    adb("shell","am","start","-W","-n",PKG+"/.LocalChatActivity")
    nav("Chat")
    text_has("Hello! How can I help?",15)
    print("PASS: history preserved across restart",flush=True)
except Exception:
    dump_failure()
    raise
finally:
    adb("shell","svc","wifi","enable")
    adb("shell","svc","data","enable")
