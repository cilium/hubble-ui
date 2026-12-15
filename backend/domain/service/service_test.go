package service

import (
	"testing"

	pbFlow "github.com/cilium/cilium/api/v1/flow"
)

func worldFlow(srcLabels, dstLabels []string, dstNames []string) *pbFlow.Flow {
	return &pbFlow.Flow{
		Source:           &pbFlow.Endpoint{Identity: 16777217, Labels: srcLabels},
		Destination:      &pbFlow.Endpoint{Identity: 16777218, Labels: dstLabels},
		DestinationNames: dstNames,
	}
}

func TestWorldServiceIdsAndNames(t *testing.T) {
	tests := []struct {
		name     string
		labels   []string
		dnsNames []string
		id       string
		svcName  string
	}{
		{
			"cidrgroup",
			[]string{
				"cidr:10.0.0.0/24",
				"cidrgroup:io.cilium.policy.cidrgroupname/my-external-service",
				"reserved:world",
			},
			nil,
			"world:my-external-service-receiver",
			"my-external-service",
		},
		{
			"cidrgroup-multiple",
			[]string{
				"cidrgroup:io.cilium.policy.cidrgroupname/monitoring",
				"cidrgroup:io.cilium.policy.cidrgroupname/web",
				"reserved:world",
			},
			nil,
			"world:monitoring-receiver",
			"monitoring",
		},
		{
			"cidrgroup-world-ipv4",
			[]string{
				"reserved:world-ipv4",
				"cidrgroup:io.cilium.policy.cidrgroupname/db-subnet",
			},
			nil,
			"world-ipv4:db-subnet-receiver",
			"db-subnet",
		},
		{
			"cidrgroup-empty-name",
			[]string{"cidrgroup:io.cilium.policy.cidrgroupname/", "reserved:world"},
			nil,
			"world-receiver",
			"world-receiver",
		},
		{
			"cidrgroup-no-name",
			[]string{"cidrgroup:io.cilium.policy.cidrgroupname", "reserved:world"},
			nil,
			"world-receiver",
			"world-receiver",
		},
		{
			"world",
			[]string{"cidr:10.0.0.0/24", "reserved:world"},
			nil,
			"world-receiver",
			"world-receiver",
		},
		{
			"world-ipv6",
			[]string{"reserved:world-ipv6"},
			nil,
			"world-ipv6-receiver",
			"world-ipv6-receiver",
		},
		{
			"cidrgroup-dns",
			[]string{
				"cidrgroup:io.cilium.policy.cidrgroupname/my-external-service",
				"reserved:world",
			},
			[]string{"api.example.com"},
			"api.example.com-receiver",
			"my-external-service",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			f := worldFlow([]string{"k8s:app=client"}, tt.labels, tt.dnsNames)

			_, receiverId := IdsFromFlowProto(f)
			if receiverId != tt.id {
				t.Errorf("receiver id = %q, want %q", receiverId, tt.id)
			}

			svc := FromEndpointProtoAndDNS(f, f.GetDestination(), tt.dnsNames)
			svc.SetIsReceiver(true)

			if svc.Id() != tt.id {
				t.Errorf("Id() = %q, want %q", svc.Id(), tt.id)
			}

			if svc.Name() != tt.svcName {
				t.Errorf("Name() = %q, want %q", svc.Name(), tt.svcName)
			}
		})
	}
}

func TestCIDRGroupsGetSeparateServices(t *testing.T) {
	first := worldFlow(nil, []string{
		"cidrgroup:io.cilium.policy.cidrgroupname/my-external-service",
		"reserved:world",
	}, nil)
	second := worldFlow(nil, []string{
		"cidrgroup:io.cilium.policy.cidrgroupname/monitoring",
		"reserved:world",
	}, nil)

	_, firstId := IdsFromFlowProto(first)
	_, secondId := IdsFromFlowProto(second)
	if firstId == secondId {
		t.Errorf("both CIDR groups got service id %q", firstId)
	}

	srcId, _ := IdsFromFlowProto(worldFlow([]string{
		"cidrgroup:io.cilium.policy.cidrgroupname/monitoring",
		"reserved:world",
	}, nil, nil))
	if srcId != "world:monitoring-sender" {
		t.Errorf("sender id = %q, want %q", srcId, "world:monitoring-sender")
	}
}

func TestPodServiceKeepsIdentityAndAppName(t *testing.T) {
	f := worldFlow(nil, []string{"k8s:app=frontend"}, nil)
	f.Destination.Identity = 1234

	_, id := IdsFromFlowProto(f)
	if id != "1234" {
		t.Errorf("id = %q, want %q", id, "1234")
	}

	svc := FromEndpointProtoAndDNS(f, f.GetDestination(), nil)
	if svc.Name() != "frontend" {
		t.Errorf("Name() = %q, want %q", svc.Name(), "frontend")
	}
}
