//go:build js && wasm

// Command totphat is the WebAssembly backend for the TOTPhat web app.
package main

import "syscall/js"

func main() {
	js.Global().Set("greet", js.FuncOf(greet))
	// Keep the Go program alive so exported functions stay callable.
	<-make(chan struct{})
}

// greet returns a friendly greeting and is exposed to JavaScript as `greet`.
func greet(this js.Value, args []js.Value) any {
	name := "world"
	if len(args) > 0 {
		name = args[0].String()
	}
	return "Hello, " + name + "!"
}
