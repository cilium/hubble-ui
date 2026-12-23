import { FilterEntry, FilterKind, Filters } from '~/domain/filtering';
import { ProtoFactory } from '~/factories/proto';

const clusterLocalSuffix = '*.cluster.local*';

const filtersWith = (filters: FilterEntry[] = []): Filters => {
  return { filters } as Filters;
};

const filtersMatching = (field: 'sourceFqdn' | 'destinationFqdn', value: string) => {
  return ProtoFactory.blacklistFlowFilters(filtersWith()).filter(f => f[field].includes(value));
};

describe('blacklistFlowFilters', () => {
  it('drops only the DNS lookups of cluster-local names', () => {
    const dst = filtersMatching('destinationFqdn', clusterLocalSuffix);
    expect(dst).toHaveLength(1);
    expect(dst[0].destinationPort).toEqual(['53']);

    const src = filtersMatching('sourceFqdn', clusterLocalSuffix);
    expect(src).toHaveLength(1);
    expect(src[0].destinationPort).toEqual(['53']);
  });

  it('keeps the traffic to a cluster-local name, as an ExternalName Service is addressed by it', () => {
    // NOTE: every filter that mentions *.cluster.local* must be bound to port 53,
    // NOTE: otherwise the flows to an ExternalName Service are dropped as well.
    const clusterLocalFilters = ProtoFactory.blacklistFlowFilters(filtersWith()).filter(
      f =>
        f.destinationFqdn.includes(clusterLocalSuffix) || f.sourceFqdn.includes(clusterLocalSuffix),
    );

    expect(clusterLocalFilters).not.toHaveLength(0);
    clusterLocalFilters.forEach(f => {
      expect(f.destinationPort).toEqual(['53']);
    });
  });

  it('leaves a user dns filter on every port', () => {
    const entry = {
      kind: FilterKind.Dns,
      query: 'example.com',
      negative: true,
      fromRequired: false,
      toRequired: true,
    } as unknown as FilterEntry;

    const filters = ProtoFactory.blacklistFlowFilters(filtersWith([entry]));
    const userFilters = filters.filter(f => f.destinationFqdn.some(q => q === 'example.com'));

    expect(userFilters).toHaveLength(1);
    expect(userFilters[0].destinationPort).toEqual([]);
  });
});
