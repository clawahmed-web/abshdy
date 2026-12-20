#!/usr/bin/env python3
"""Fresh emulator-only smoke: offline greeting, speech capability, model and history."""
import os,re,subprocess,sys,time,shlex,hashlib,xml.etree.ElementTree as ET
from pathlib import Path
from android_smoke_policy import answer_for_turn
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
    return wait_node(lambda n:value.casefold() in n.get("text","").casefold(),timeout,label=value)
def voice_check():
    nav("Settings")
    for label,choice in (("English","English"),("Arabic","العربية")):
        click(text_has("Test offline voice"))
        click(text_has(choice))
        result=wait_node(lambda n:any(x in n.get("text","") for x in ("Offline speech completed","No installed offline voice","Local TTS not ready","Local speech timed out","Offline speech failed","Local speech unavailable","Local speech request failed")),75,label=label+" TTS terminal outcome").get("text","")
        if "Offline speech completed" in result:
            print("PASS:",label,"offline TTS completion callback; acoustic quality unverified",flush=True)
        elif "No installed offline voice" in result or "Local TTS not ready" in result:
            print("UNVERIFIED:",label,"emulator lacks ready offline voice:",result,flush=True)
        else:
            raise AssertionError(label+" TTS returned failure: "+result)
    nav("Chat")
def assistant_messages(ui):
    return [n.get("content-desc","").removeprefix("Assistant message: ") for n in ui if n.get("content-desc","").startswith("Assistant message: ")]
def expect_answer(pattern,label):
    def correct(n):
        return n.get("content-desc","").startswith("Assistant message: ") and re.search(pattern,n.get("text","")) is not None
    wait_node(correct,20,label=label)
def expect_turn_answer(question,pattern,label):
    answer=answer_for_turn(nodes(),question)
    if answer is None or not re.search(pattern,answer):
        raise AssertionError(label+": unexpected current-turn answer: "+repr(answer))
def submit_ascii(value):
    click(button("Chat input"))
    adb("shell","input","text",value.replace(" ","%s"))
    click(button("Chat send"))
def submit_shared(value):
    # Existing user-reviewed ACTION_SEND draft flow; Unicode does not depend on adb input text keyboard.
    cmd="am start -W -a android.intent.action.SEND -t text/plain -n "+PKG+"/.LocalChatActivity --es android.intent.extra.TEXT "+shlex.quote(value)
    adb("shell",cmd)
    click(text_has("Use as draft"))
    wait_node(lambda n:n.get("content-desc")=="Chat input" and n.get("text")==value,20,label="Unicode draft")
    click(button("Chat send"))
def completed():
    terminal=wait_node(lambda n:any(x in n.get("text","") for x in ("Local response complete","Model failed","Model decode failed","Invalid or repetitive response","Model response timed out","Runtime deadline exceeded","Insufficient memory","Incompatible runtime","Repetitive or oversized response stopped")),190,label="model terminal state")
    if "Local response complete" not in terminal.get("text",""):
        raise AssertionError(terminal.get("text",""))
def verify_history():
    # The chat opens at the bottom. Validate visible recent answers first, then scroll the real history to its top.
    expect_answer(r"(?<!\d)7(?!\d)","restored second answer") if any(re.search(r"(?<!\d)7(?!\d)",x) for x in assistant_messages(nodes())) else None
    for _ in range(12):
        ui=nodes()
        if any("Hello! How can I help?" in x for x in assistant_messages(ui)): return
        h=next((n for n in ui if n.get("content-desc")=="Chat history"),None)
        if not h: raise AssertionError("Chat history not visible")
        x1,y1,x2,y2=map(int,re.findall(r"\d+",h["bounds"]))
        adb("shell","input","swipe",str((x1+x2)//2),str(y1+(y2-y1)//5),str((x1+x2)//2),str(y2-(y2-y1)//5),"400")
    raise AssertionError("Original greeting not visible after scrolling history")
def seed_candidate_model(model_path):
    path=Path(model_path)
    expected_bytes=2659057664
    expected_hash="f0794bc77efeaaf4f7af815f04c483b19b8f2ae4a102cef1b7b760a25848a18e"
    if not path.is_file() or path.stat().st_size!=expected_bytes:
        raise AssertionError("R10 candidate model has an unexpected file size")
    digest=hashlib.sha256()
    with path.open("rb") as source:
        for chunk in iter(lambda:source.read(4*1024*1024),b""):
            digest.update(chunk)
    if digest.hexdigest()!=expected_hash:
        raise AssertionError("R10 candidate model SHA-256 mismatch")
    # Stream bytes directly to a process running as the app UID. A chmod on
    # the staged file is insufficient when /data/local/tmp itself is not
    # traversable by that UID; never relax shared /data directory permissions.
    preferences='<map><string name="model_filename">qwen3_4b_mixed_int4.litertlm</string></map>'
    write_command="mkdir -p files shared_prefs && cat > files/local-model.litertlm"
    with path.open("rb") as source:
        subprocess.run(
            [ADB,"exec-in","run-as",PKG,"sh","-c",write_command],
            stdin=source,stdout=subprocess.PIPE,stderr=subprocess.PIPE,
            timeout=900,check=True,
        )
    verify_command=(
        "test \"$(wc -c < files/local-model.litertlm)\" -eq "+str(expected_bytes)
        +" && test \"$(sha256sum files/local-model.litertlm | cut -d ' ' -f 1)\" = "+expected_hash
        +" && printf '%s' '"+preferences+"' > shared_prefs/local_chat.xml"
    )
    verification=subprocess.run(
        [ADB,"shell","run-as",PKG,"sh","-c",
         "actual_bytes=$(wc -c < files/local-model.litertlm); "
         +"actual_hash=$(sha256sum files/local-model.litertlm | cut -d ' ' -f 1); "
         +"printf 'bytes=%s\\nhash=%s\\n' \\"$actual_bytes\\" \\"$actual_hash\\"; "
         +"test \\"$actual_bytes\\" -eq "+str(expected_bytes)
         +" && test \\"$actual_hash\\" = "+expected_hash
         +" && printf '%s' '"+preferences+"' > shared_prefs/local_chat.xml"],
        capture_output=True,text=True,timeout=120,
    )
    if verification.returncode:
        raise RuntimeError(
            "App-private model verification failed (exit "
            +str(verification.returncode)+"): "
            +(verification.stdout or "")+" "+(verification.stderr or "")
        )
    print("PASS: app-private model size and SHA-256 verified",flush=True)
    print("PASS: streamed pinned R10 candidate directly into app-private storage",flush=True)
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
adb("install","-r",sys.argv[1],timeout=240)
adb("shell","pm","clear",PKG)
if len(sys.argv)>2:
    seed_candidate_model(sys.argv[2])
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
    end=time.monotonic()+420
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
    expect_turn_answer("What is 2 plus 2?",r"(?<!\d)4(?!\d)","first arithmetic answer")
    print("PASS: actual bundled model offline response",flush=True)
    click(button("Chat input"))
    adb("shell","input","text","What%sis%s3%splus%s4?")
    click(button("Chat send"))
    text_has("What is 3 plus 4?",15)
    text_has("Local response complete",190)
    expect_turn_answer("What is 3 plus 4?",r"(?<!\d)7(?!\d)","second arithmetic answer")
    print("PASS: second bundled model offline turn",flush=True)
    adb("shell","am","force-stop",PKG)
    adb("shell","am","start","-W","-n",PKG+"/.LocalChatActivity")
    nav("Chat")
    expect_answer(r"(?<!\d)7(?!\d)","restored latest model reply")
    verify_history()
    print("PASS: history preserved across restart",flush=True)
    submit_ascii("Write a detailed story about a garden with many different flowers and describe each flower in a separate paragraph.")
    stop=wait_node(lambda n:n.get("content-desc")=="Chat send" and n.get("enabled")=="true" and "Stop" in n.get("text",""),20,label="active generation stop")
    click(stop)
    text_has("Stopped",30)
    button("Chat send")
    print("PASS: cancellation acknowledged and composer unlocked",flush=True)
    submit_ascii("What is 5 plus 6?")
    completed()
    expect_turn_answer("What is 5 plus 6?",r"(?<!\d)11(?!\d)","post-cancellation recovery answer")
    print("PASS: model usable after cancellation",flush=True)
    # Check more than one Arabic prompt and report accuracy failures together.
    quality_errors=[]
    for prompt,pattern,label in (
        ("ما عاصمة مصر؟ أجب بالعربية بكلمة واحدة.","القاهرة","Arabic capital answer"),
        ("ما ناتج أربعة زائد أربعة؟ أجب برقم واحد.",r"(?<!\d)[8٨۸](?!\d)|ثمانية","Arabic arithmetic answer"),
        ("ما عاصمة اليابان؟ أجب بالعربية بكلمة واحدة.","طوكيو","Second Arabic fact answer"),
        ("كام يوم في الأسبوع؟ قول الرقم بس.",r"(?<!\d)[7٧۷](?!\d)|سبعة","Egyptian Arabic answer"),
    ):
        submit_shared(prompt)
        completed()
        try:
            expect_turn_answer(prompt,pattern,label)
        except AssertionError as e:
            print("FAIL:",e,flush=True)
            quality_errors.append(str(e))
        else:
            print("PASS:",label,flush=True)
    if quality_errors:
        raise AssertionError("Arabic quality gate: "+" | ".join(quality_errors))
except Exception:
    dump_failure()
    raise
finally:
    adb("shell","svc","wifi","enable")
    adb("shell","svc","data","enable")
