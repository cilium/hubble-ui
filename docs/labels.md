# Labels Used by Hubble UI

Hubble UI inspects Cilium endpoint and flow labels to name services on the Service Map, identify special cluster entities, and apply built-in visibility filters. This document describes the exact labels and normalization rules implemented in [`src/domain/labels.ts`](../src/domain/labels.ts) and [`backend/domain/labels/labels.go`](../backend/domain/labels/labels.go).

## Label Normalization

Before matching label keys, Hubble UI strips common source prefixes:

| Component | Stripped Prefixes | Case Handling |
| :--- | :--- | :--- |
| Frontend (`src/domain/labels.ts`) | `any:`, `k8s:`, `cni:`, `io.kubernetes.pod.`, `app.kubernetes.io/`, `covalent.io/` | Lowercased; trailing `=` trimmed |
| Backend (`backend/domain/labels/labels.go`) | `k8s:`, `io.kubernetes.pod.`, `app.kubernetes.io/` | Preserved |

For namespace label keys, the frontend also strips `k8s:io.kubernetes.pod.namespace.labels.`, `k8s:io.kubernetes.pod.namespace`, `io.kubernetes.pod.namespace.labels.`, and `io.kubernetes.pod.namespace`.

## Service Map Naming

Hubble UI derives a service's display name from its endpoint labels using the following keys (after normalization):

- `app` (for example, `k8s:app=frontend`)
- `name` (for example, `k8s:app.kubernetes.io/name=frontend` or `k8s:name=frontend`)
- `functionName` / `functionname` (backend checks `functionName`; frontend lowercases to `functionname`)
- `k8s-app` (for example, `k8s:k8s-app=kube-dns`)

The first matching label in the endpoint's label list wins.

### Kubernetes Recommended Labels

Because `app.kubernetes.io/` is stripped during normalization, `app.kubernetes.io/name` normalizes to `name` and is used for service naming. Other [Kubernetes recommended labels](https://kubernetes.io/docs/concepts/overview/working-with-objects/common-labels/#labels) such as `app.kubernetes.io/instance`, `app.kubernetes.io/component`, and `app.kubernetes.io/part-of` are not used for service naming. If multiple distinct workloads share the same `app.kubernetes.io/name` value, they will display the same application name on the Service Map.

### Display Caption Fallback Order

On the frontend ([`src/domain/service-map/card.ts`](../src/domain/service-map/card.ts)), a service card's caption is resolved in this order:

1. **External DNS name**: if the service is a `world` entity with resolved DNS names, the first DNS name is shown.
2. **Ingress**: if the service has `reserved:ingress`, `Ingress` is shown.
3. **Explicit app label or reserved identity**: the first label matching `app`, `name`, `functionname`, or `k8s-app`, or a `reserved:*` label (with the `reserved:` prefix removed, such as `remote-node`).
4. **Key-segment fallback**: if no exact key matches, the frontend splits normalized label keys on `-`, `.`, `/`, and `=` and checks whether any segment matches `app`, `name`, `functionname`, or `k8s-app`.
5. **Workload name**: the first non-empty Kubernetes workload name (`service.workloads[0].name`).
6. **Default**: `Unknown App`.

## Reserved Labels

Hubble UI recognizes standard Cilium `reserved:*` identity labels:

| Label | Meaning / UI Behavior |
| :--- | :--- |
| `reserved:host` | Local host/node endpoint. Hidden when the **Hide host service** filter is enabled. |
| `reserved:remote-node` | Remote cluster node endpoint. Hidden when the **Hide remote-node service** filter is enabled. |
| `reserved:world` | External traffic outside the cluster. Displayed using its DNS name when available. |
| `reserved:world-ipv4` | External IPv4 traffic (frontend). |
| `reserved:world-ipv6` | External IPv6 traffic (frontend). |
| `reserved:kube-apiserver` | Kubernetes API server endpoint. |
| `reserved:ingress` | Cilium Ingress endpoint (frontend). Displayed as `Ingress`. |
| `reserved:health` | Cilium health-checking endpoint. |
| `reserved:init` | Endpoint awaiting identity resolution. |
| `reserved:unmanaged` | Unmanaged endpoint. |
| `reserved:unknown` | Unknown identity. Excluded by default in flow blacklist filters ([`src/factories/proto/index.ts`](../src/factories/proto/index.ts)). |

## Special and Metadata Labels

| Label | Purpose |
| :--- | :--- |
| `k8s:k8s-app=kube-dns` | Identifies `kube-dns` / CoreDNS. Used by the **Hide kube-dns** toggle (filters out flows from `k8s:k8s-app=kube-dns` and flows to `k8s:k8s-app=kube-dns` on port `53`). |
| `k8s:app=prometheus` | Identifies Prometheus. Used by the **Hide Prometheus** toggle. |
| `io.kubernetes.pod.namespace` | Fallback source for a service's namespace when `service.namespace` is empty. |
| `io.cilium.k8s.policy.cluster` | Used to extract the cluster name (`clusterName`) for multi-cluster views. |
| `cni:com.isovalent.v1alpha1.network.attachment` | Comma-separated list of network attachments shown on service cards. |
| `k8s:io.cilium.k8s.policy.name` | Cilium Network Policy name metadata. |
| `k8s:io.cilium.k8s.policy.uid` | Cilium Network Policy UUID metadata. |

## Label Filtering Behavior

When constructing flow filters from user-supplied label queries (`Labels.ensureK8sPrefix`), Hubble UI automatically prepends `k8s:` unless the label already starts with `k8s:` or matches a recognized `reserved:*` label.
