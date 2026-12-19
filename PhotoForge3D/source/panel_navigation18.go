package main

// PanelTabStep18 moves keyboard focus through the inspector tab strip.
// It wraps in both directions and rejects invalid state or zero movement.
func PanelTabStep18(current, delta, count int) int {
	if count <= 0 || current < 0 || current >= count || delta == 0 {
		return current
	}
	step := delta % count
	next := (current + step) % count
	if next < 0 { next += count }
	return next
}

// WorkspaceStep18 provides the same predictable keyboard traversal for the
// primary workspace strip without changing any workspace's underlying state.
func WorkspaceStep18(current, delta, count int) int {
	return PanelTabStep18(current, delta, count)
}
