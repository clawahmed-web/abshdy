#!/usr/bin/env python3
"""Fresh emulator UI smoke; never clears data on a physical device."""
import os, re, subprocess, sys, time, xml.etree.ElementTree as ET
ADB = os.environ.get("ADB", "adb")
def adb(*args):
    return subprocess.check_output([ADB,*args],text=True,timeout=45).strip()
def nodes():
    adb("shell","uiautomator","dump","/sdcard/abshdy-smoke.xml")
    return list(ET.fromstring(adb("shell","cat","/sdcard/abshdy-smoke.xml")).iter("node"))
def wait_node(predicate, timeout=45):
    end=time.monotonic()+timeout
    while time.monotonic()<end:
        try:
            for n in nodes():
                if predicate(n.attrib): return n.attrib
        except (subprocess.SubprocessError,ET.ParseError): pass
        time.sleep(1)
    raise AssertionError("Expected UI element not found")
def click(n):
    x1,y1,x2,y2=map(int,re.findall(r"\d+",n["bounds"]))
    adb("shell","input","tap",str((x1+x2)//2),str((y1+y2)//2))
if adb("shell","getprop","ro.kernel.qemu")!="1":
    raise SystemExit("Refusing to clear data or change network on a non-emulator.")
pkg="com.abshdy.app"
adb("install","-r",sys.argv[1])
adb("shell","pm","clear",pkg)
adb("shell","svc","wifi","disable")
adb("shell","svc","data","disable")
try:
    adb("shell","am","start","-W","-n",pkg+"/.LocalChatActivity")
    click(wait_node(lambda n:n.get("content-desc","").endswith("Chat") or n.get("text","").endswith("Chat")))
    click(wait_node(lambda n:n.get("content-desc")=="Chat input" and n.get("enabled")=="true"))
    adb("shell","input","text","Hi")
    click(wait_node(lambda n:n.get("content-desc")=="Chat send" and n.get("enabled")=="true"))
    wait_node(lambda n:"Hello! How can I help?" in n.get("text",""),15)
    print("PASS: fresh install, offline, UI greeting and response visible",flush=True)
    click(wait_node(lambda n:n.get("content-desc")=="Chat input" and n.get("enabled")=="true"))
    adb("shell","input","text","What%sis%s2%splus%s2?")
    click(wait_node(lambda n:n.get("content-desc")=="Chat send" and n.get("enabled")=="true"))
    wait_node(lambda n:"Text model ready to try" in n.get("text",""),120)
    click(wait_node(lambda n:n.get("content-desc")=="Chat send" and n.get("enabled")=="true"))
    wait_node(lambda n:"Local response complete" in n.get("text",""),200)
    # Completed model reply, not the deterministic greeting. Check answer without matching prompt.
    wait_node(lambda n:re.search(r"(?<!\d)4(?!\d)",n.get("text","")) is not None and "What is 2 plus 2" not in n.get("text",""),15)
    print("PASS: bundled model prepared and generated a real offline arithmetic answer",flush=True)
finally:
    adb("shell","svc","wifi","enable")
    adb("shell","svc","data","enable")
