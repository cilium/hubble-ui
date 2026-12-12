import { Labels, ReservedLabel } from '~/domain/labels';
import { ServiceCard } from '~/domain/service-map';
import { services } from '~/testing/data';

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

  test('filterEntries: reserved:world', () => {
    const card = worldCard([
      'cidrgroup:io.cilium.policy.cidrgroupname/my-external-service',
      'reserved:world',
    ]);

    const labelQueries = card.filterEntries.filter(fe => fe.isLabel).map(fe => fe.query);

    expect(labelQueries).toEqual([ReservedLabel.World]);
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
