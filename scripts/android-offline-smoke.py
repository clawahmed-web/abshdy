"""Exercise the real debug APK on an offline emulator; no mocked inference."""
import json
import re
import subprocess
import time
import xml.etree.ElementTree as ET
from pathlib import Path

PACKAGE = "com.abshdy.app"
ACTIVITY = PACKAGE + "/.LocalChatActivity"
APK = "android/app/build/outputs/apk/debug/app-debug.apk"
def adb(*args, **kwargs):
    return subprocess.run(["adb", *args], check=True, capture_output=True, timeout=kwargs.pop("timeout", 45), **kwargs).stdout.decode("utf-8", "replace").strip()
def launch():
    adb("shell", "am", "start", "-W", "-n", ACTIVITY)
    time.sleep(3)
def ui():
    adb("shell", "uiautomator", "dump", "/sdcard/abshdy.xml")
    return ET.fromstring(adb("shell", "cat", "/sdcard/abshdy.xml"))
def click(node):
    a,b,c,d=map(int,re.findall(r"\d+",node.attrib["bounds"]))
    adb("shell","input","tap",str((a+c)//2),str((b+d)//2))
def history():
    try:
        raw=adb("shell","run-as",PACKAGE,"cat","shared_prefs/local_chat.xml")
        for value in ET.fromstring(raw).findall("string"):
            if value.attrib.get("name")=="history":
                return json.loads(value.text or "[]")
    except (subprocess.SubprocessError,ET.ParseError,json.JSONDecodeError):
        pass
    return []
adb("install","-r",APK,timeout=180)
adb("shell","pm","clear",PACKAGE)
adb("shell","cmd","connectivity","airplane-mode","enable")
adb("shell","svc","wifi","disable")
adb("shell","svc","data","disable")
assert adb("shell","settings","get","global","airplane_mode_on")=="1"
launch()
root=ui()
assert any("استيراد نموذج" in n.attrib.get("text","") for n in root.iter("node")), "Native offline screen did not launch"
assert any(n.attrib.get("text")=="إرسال / Send locally" and n.attrib.get("enabled")=="false" for n in root.iter("node")), "Send must be disabled without a model"
print("PASS: offline launch, import control, send disabled before model",flush=True)
adb("shell","am","force-stop",PACKAGE)
# Seed the known test model into the debug sandbox. This tests inference, not the document picker.
with open("/tmp/qwen.litertlm","rb") as model:
    subprocess.run(["adb","shell","-T",f'run-as {PACKAGE} sh -c "mkdir -p files && cat > files/local-model.litertlm"'],stdin=model,check=True,timeout=300)
size=adb("shell","run-as",PACKAGE,"stat","-c","%s","files/local-model.litertlm")
assert int(size)==Path("/tmp/qwen.litertlm").stat().st_size
launch()
root=ui()
edit=next(n for n in root.iter("node") if n.attrib.get("class")=="android.widget.EditText")
click(edit)
adb("shell","input","text","Reply%swith%sOK%s/no_think")
root=ui()
send=next(n for n in root.iter("node") if n.attrib.get("text")=="إرسال / Send locally")
assert send.attrib.get("enabled")=="true"
click(send)
deadline=time.monotonic()+300
while time.monotonic()<deadline:
    entries=history()
    if any(x.get("role")=="assistant" and x.get("text","").strip() for x in entries):
        break
    time.sleep(5)
else:
    raise AssertionError("No actual local model response persisted within 300s")
assert any(x.get("role")=="user" and "Reply with OK" in x.get("text","") for x in entries)
assert adb("shell","settings","get","global","airplane_mode_on")=="1"
print("PASS: actual local response persisted while airplane mode enabled",flush=True)
adb("shell","am","force-stop",PACKAGE)
launch()
assert history()==entries,"Local history failed restart check"
print("PASS: chat persisted after process restart",flush=True)
