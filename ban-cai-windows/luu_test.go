package main

import (
	"os"
	"path/filepath"
	"testing"
)

func TestLuu(t *testing.T) {
	tep := filepath.Join(t.TempDir(), "du-lieu.json")
	s := func(v string) *string { return &v }
	l := moLuu(tep)
	if err := l.Ghi(map[string]*string{"a": s("1</script>"), "b": s("2")}); err != nil {
		t.Fatal(err)
	}
	if err := l.Ghi(map[string]*string{"b": nil}); err != nil {
		t.Fatal(err)
	}
	if got := string(moLuu(tep).MaJS()); got != `window.__daLuu={"a":"1\u003c/script\u003e","b":null};` {
		t.Fatal(got)
	}
	os.WriteFile(tep, []byte("{hỏng"), 0o600)
	if got := string(moLuu(tep).MaJS()); got != "window.__daLuu={};" {
		t.Fatal(got)
	}
}
