import { filterFlow, Filters } from '~/domain/filtering';
import { Flow } from '~/domain/flows';
import { Labels, ReservedLabel } from '~/domain/labels';
import { ServiceCard } from '~/domain/service-map';
import { flows, services } from '~/testing/data';

const worldCard = (labels: string[], dnsNames: string[] = []) => {
  return ServiceCard.fromService({
    ...services.worldIPv4,
    labels: labels.map(l => Labels.toKV(l)),
    dnsNames,
  });
};

describe('ServiceCard', () => {
  test.each([
    [
      [
        'cidr:10.0.0.0/24',
        'cidrgroup:io.cilium.policy.cidrgroupname/my-external-service',
        'reserved:world',
      ],
      'my-external-service',
    ],
    [['reserved:world', 'cidrgroup:io.cilium.policy.cidrgroupname/monitoring'], 'monitoring'],
    [['reserved:world-ipv6', 'cidrgroup:io.cilium.policy.cidrgroupname/db-subnet'], 'db-subnet'],
    [['cidrgroup:io.cilium.policy.cidrgroupname/', 'reserved:world'], 'world'],
    [['cidrgroup:io.cilium.policy.cidrgroupname', 'reserved:world'], 'world'],
    [['cidr:10.0.0.0/24', 'reserved:world'], 'world'],
    [['reserved:world-ipv4'], 'world-ipv4'],
  ])('%j -> caption=%s', (labels, caption) => {
    const card = worldCard(labels);

    expect(card.isWorld).toBe(true);
    expect(card.caption).toBe(caption);
  });

  test('caption: dnsNames', () => {
    const card = worldCard(
      ['cidrgroup:io.cilium.policy.cidrgroupname/my-external-service', 'reserved:world'],
      ['api.example.com'],
    );

    expect(card.caption).toBe('api.example.com');
  });

  test('filterEntries: CIDR group', () => {
    const group = 'cidrgroup:io.cilium.policy.cidrgroupname/monitoring';
    const other = 'cidrgroup:io.cilium.policy.cidrgroupname/web';
    const card = worldCard([group, other, ReservedLabel.World]);
    const filters = new Filters({ filters: card.filterEntries });
    const matches = (source: string[], destination: string[]) =>
      filterFlow(
        new Flow({
          ...flows.hubbleOne,
          source: { ...flows.hubbleOne.source!, labels: source },
          destination: { ...flows.hubbleOne.destination!, labels: destination },
        }),
        filters,
      );

    expect(card.caption).toBe('monitoring');
    expect(card.filterEntries.map(fe => fe.query)).toEqual([group]);
    expect(matches([group, ReservedLabel.World], [])).toBe(true);
    expect(matches([], [group, ReservedLabel.World])).toBe(true);
    expect(matches([], [other, ReservedLabel.World])).toBe(false);
    expect(matches([ReservedLabel.World], [])).toBe(false);
  });

  test('filterEntries: reserved:world', () => {
    const card = worldCard([ReservedLabel.World]);
    expect(card.filterEntries.filter(fe => fe.isLabel).map(fe => fe.query)).toEqual([
      ReservedLabel.World,
    ]);
  });

  test('caption: !isWorld', () => {
    const card = ServiceCard.fromService({
      ...services.regular,
      labels: [
        ...services.regular.labels,
        Labels.toKV('cidrgroup:io.cilium.policy.cidrgroupname/my-external-service'),
      ],
    });

    expect(card.isWorld).toBe(false);
    expect(card.caption).toBe('regular-service');
  });
});
