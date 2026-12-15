package labels

import (
	"strings"
)

type ReservedLabel string
type SpecialLabel string

const (
	ReservedLabelHost          ReservedLabel = "reserved:host"
	ReservedLabelWorld         ReservedLabel = "reserved:world"
	ReservedLabelWorldIPv4     ReservedLabel = "reserved:world-ipv4"
	ReservedLabelWorldIPv6     ReservedLabel = "reserved:world-ipv6"
	ReservedLabelHealth        ReservedLabel = "reserved:health"
	ReservedLabelInit          ReservedLabel = "reserved:init"
	ReservedLabelRemoteNode    ReservedLabel = "reserved:remote-node"
	ReservedLabelUnmanaged     ReservedLabel = "reserved:unmanaged"
	ReservedLabelUnknown       ReservedLabel = "reserved:unknown"
	ReservedLabelKubeAPIServer ReservedLabel = "reserved:kube-apiserver"

	SpecialLabelKubeDNS    SpecialLabel = "k8s:k8s-app=kube-dns"
	SpecialLabelPrometheus SpecialLabel = "k8s:app=prometheus"

	CIDRGroupNamePrefix = "cidrgroup:io.cilium.policy.cidrgroupname/"
)

var (
	prefixes = []string{"k8s:", "io.kubernetes.pod.", "app.kubernetes.io/"}
	appKeys  = []string{"app", "name", "functionName", "k8s-app"}
)

type LabelProps struct {
	IsHost          bool
	IsWorld         bool
	IsRemoteNode    bool
	IsKubeDNS       bool
	IsKubeAPIServer bool
	IsInit          bool
	IsHealth        bool
	IsPrometheus    bool
	AppName         *string

	// WorldName is the world label without its "reserved:" prefix: "world",
	// "world-ipv4" or "world-ipv6". Empty when IsWorld is false.
	WorldName string

	CIDRGroupName string
}

func Props(labels []string) *LabelProps {
	props := new(LabelProps)

	for _, lbl := range labels {
		k, v := LabelAsKeyValue(lbl, true)

		if props.CIDRGroupName == "" {
			props.CIDRGroupName = cidrGroupNameFromLabel(lbl)
		}

		props.IsHost = props.IsHost || k == string(ReservedLabelHost)
		if isWorldLabel(k) {
			props.IsWorld = true
			if props.WorldName == "" {
				props.WorldName = strings.TrimPrefix(k, "reserved:")
			}
		}
		props.IsInit = props.IsInit || k == string(ReservedLabelInit)
		props.IsHealth = props.IsHealth || k == string(ReservedLabelHealth)
		props.IsRemoteNode = props.IsRemoteNode || k == string(
			ReservedLabelRemoteNode,
		)
		props.IsKubeDNS = props.IsKubeDNS || lbl == string(SpecialLabelKubeDNS)
		props.IsPrometheus = props.IsPrometheus || lbl == string(
			SpecialLabelPrometheus,
		)
		props.IsKubeAPIServer = props.IsKubeAPIServer || k == string(
			ReservedLabelKubeAPIServer,
		)

		if props.AppName != nil {
			continue
		}

		props.AppName = appNameFromKV(k, v)
	}

	return props
}

// isWorldLabel reports whether k is a world label. Dual-stack clusters label
// world traffic reserved:world-ipv4 / reserved:world-ipv6 instead of
// reserved:world.
func isWorldLabel(k string) bool {
	switch k {
	case string(ReservedLabelWorld),
		string(ReservedLabelWorldIPv4),
		string(ReservedLabelWorldIPv6):
		return true
	}

	return false
}

func cidrGroupNameFromLabel(lbl string) string {
	k, _ := LabelAsKeyValue(lbl, false)

	name, found := strings.CutPrefix(k, CIDRGroupNamePrefix)
	if !found {
		return ""
	}

	return name
}

func LabelAsKeyValue(lbl string, normalize bool) (string, string) {
	parts := strings.SplitN(lbl, "=", 2)
	n := len(parts)

	k, v := "", ""
	if n >= 1 {
		k = parts[0]
	}

	if n == 2 {
		v = parts[1]
	}

	if normalize {
		k = NormalizeKey(k)
	}

	return k, v
}

func NormalizeKey(labelKey string) string {
	for _, prefix := range prefixes {
		labelKey = strings.ReplaceAll(labelKey, prefix, "")
	}

	return labelKey
}

func appNameFromKV(k, v string) *string {
	for _, appKey := range appKeys {
		if k == appKey {
			return &v
		}
	}

	return nil
}
