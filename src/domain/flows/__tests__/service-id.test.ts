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
});
