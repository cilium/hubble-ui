import { Flow } from '~/domain/flows';
import { flows } from '~/testing/data';

describe('Flow world service ids', () => {
  test.each([
    ['reserved:world', 'world'],
    ['reserved:world-ipv4', 'world-ipv4'],
    ['reserved:world-ipv6', 'world-ipv6'],
  ])('keeps %s in the fallback id', (label, prefix) => {
    const flow = new Flow({
      ...flows.hubbleOne,
      source: { ...flows.hubbleOne.source!, labels: [label] },
      destination: { ...flows.hubbleOne.destination!, labels: [label] },
      sourceNamesList: [],
      destinationNamesList: [],
    });

    expect(flow.sourceServiceId).toBe(`${prefix}-sender`);
    expect(flow.destinationServiceId).toBe(`${prefix}-receiver`);
  });

  test.each([
    [
      ['cidrgroup:io.cilium.policy.cidrgroupname/my-external-service', 'reserved:world'],
      'world:my-external-service',
    ],
    [
      ['reserved:world-ipv4', 'cidrgroup:io.cilium.policy.cidrgroupname/monitoring'],
      'world-ipv4:monitoring',
    ],
    [
      [
        'cidrgroup:io.cilium.policy.cidrgroupname/monitoring',
        'cidrgroup:io.cilium.policy.cidrgroupname/web',
        'reserved:world',
      ],
      'world:monitoring',
    ],
    [['cidrgroup:io.cilium.policy.cidrgroupname/', 'reserved:world'], 'world'],
    [['cidrgroup:io.cilium.policy.cidrgroupname', 'reserved:world'], 'world'],
  ])('uses CIDR group of %j in the fallback id', (labels, prefix) => {
    const flow = new Flow({
      ...flows.hubbleOne,
      source: { ...flows.hubbleOne.source!, labels },
      destination: { ...flows.hubbleOne.destination!, labels },
      sourceNamesList: [],
      destinationNamesList: [],
    });

    expect(flow.sourceServiceId).toBe(`${prefix}-sender`);
    expect(flow.destinationServiceId).toBe(`${prefix}-receiver`);
  });

  test('keeps DNS id for a CIDR group with a DNS name', () => {
    const flow = new Flow({
      ...flows.hubbleOne,
      destination: {
        ...flows.hubbleOne.destination!,
        labels: ['cidrgroup:io.cilium.policy.cidrgroupname/my-external-service', 'reserved:world'],
      },
      destinationNamesList: ['api.example.com'],
    });

    expect(flow.destinationServiceId).toBe('api.example.com-receiver');
  });
});
