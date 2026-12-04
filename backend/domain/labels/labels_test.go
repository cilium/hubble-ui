package labels

import "testing"

func TestPropsWorld(t *testing.T) {
	tests := []struct {
		name      string
		labels    []string
		isWorld   bool
		worldName string
	}{
		{"world", []string{"reserved:world"}, true, "world"},
		{"world-ipv4", []string{"reserved:world-ipv4"}, true, "world-ipv4"},
		{"world-ipv6", []string{"reserved:world-ipv6"}, true, "world-ipv6"},
		{"non-world", []string{"k8s:app=frontend"}, false, ""},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			props := Props(tt.labels)

			if props.IsWorld != tt.isWorld {
				t.Errorf("IsWorld = %v, want %v", props.IsWorld, tt.isWorld)
			}

			if props.WorldName != tt.worldName {
				t.Errorf("WorldName = %q, want %q", props.WorldName, tt.worldName)
			}
		})
	}
}
