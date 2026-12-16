//go:build windows

package main

import (
	"crypto/sha256"
	"fmt"
	"runtime"
	"syscall"
)

func lockRuntime(root string) (func(), error) {
	// Windows mutex ownership is thread-specific.
	runtime.LockOSThread()
	k := syscall.NewLazyDLL("kernel32.dll")
	name, _ := syscall.UTF16PtrFromString(fmt.Sprintf("Local\\PhotoForgeRuntime-%x", sha256.Sum256([]byte(root))))
	h, _, e := k.NewProc("CreateMutexW").Call(0, 0, ptr(name))
	if h == 0 {
		runtime.UnlockOSThread()
		return nil, e
	}
	v, _, _ := k.NewProc("WaitForSingleObject").Call(h, 0)
	if v != 0 && v != 0x80 {
		k.NewProc("CloseHandle").Call(h)
		runtime.UnlockOSThread()
		return nil, fmt.Errorf("Another PhotoForge instance is preparing the AI runtime. Close it or retry when finished")
	}
	return func() { k.NewProc("ReleaseMutex").Call(h); k.NewProc("CloseHandle").Call(h); runtime.UnlockOSThread() }, nil
}
