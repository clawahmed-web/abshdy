package main

func lockRuntime(root string) (func(), error) { return func() {}, nil }
