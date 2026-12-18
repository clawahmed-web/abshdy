package main

import (
	"encoding/json"
)

// The same path is used by the manual Save command and deterministic fixtures.
// Do not require a valid studio mapping here: mesh editing can legitimately
// leave an old mapping that the user must rebuild after reopening.
func SaveProject18(path string, p Project) error {
	if e := ValidateProject17(p); e != nil { return e }
	b, e := json.Marshal(p)
	if e != nil { return e }
	return AtomicProject17(path,b)
}
