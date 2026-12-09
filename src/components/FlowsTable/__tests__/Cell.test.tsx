import React from 'react';
import { render, data } from '~/testing';

import { Cell, formatL7Latency } from '~/components/FlowsTable/Cell';
import { Column } from '~/components/FlowsTable/general';
import { Flow } from '~/domain/flows';
import { FlowType, L7FlowType } from '~/domain/hubble';

const baseHttpFlow = {
  ...data.flows.hubbleWithHttp200,
  type: FlowType.L7,
};

describe('FlowsTable: Cell L7/HTTP latency', () => {
  test('renders sub-millisecond HTTP response latency with appropriate units instead of 0ms', () => {
    const flow = new Flow(baseHttpFlow);
    const { container } = render(<Cell flow={flow} kind={Column.L7Info} />);

    const latencyEl = container.querySelector('.latency');
    expect(latencyEl).not.toBeNull();
    expect(latencyEl!.textContent).toBe('52.13 µs');

    const httpEl = container.querySelector('.http');
    expect(httpEl?.getAttribute('title')).toBe('GET 200 OK / 52.13 µs');
  });

  test('renders millisecond and second HTTP response latencies', () => {
    const msFlow = new Flow({
      ...baseHttpFlow,
      l7: {
        ...baseHttpFlow.l7!,
        latencyNs: 12_500_000,
      },
    });
    const { container: msContainer } = render(<Cell flow={msFlow} kind={Column.L7Info} />);
    expect(msContainer.querySelector('.latency')?.textContent).toBe('12.50 ms');

    const secFlow = new Flow({
      ...baseHttpFlow,
      l7: {
        ...baseHttpFlow.l7!,
        latencyNs: 1_500_000_000,
      },
    });
    const { container: secContainer } = render(<Cell flow={secFlow} kind={Column.L7Info} />);
    expect(secContainer.querySelector('.latency')?.textContent).toBe('1.50 s');
  });

  test('omits latency for HTTP request flows', () => {
    const requestFlow = new Flow({
      ...baseHttpFlow,
      l7: {
        ...baseHttpFlow.l7!,
        type: L7FlowType.Request,
        latencyNs: 0,
        http: {
          ...baseHttpFlow.l7!.http!,
          code: 0,
        },
      },
    });
    const { container } = render(<Cell flow={requestFlow} kind={Column.L7Info} />);

    expect(container.querySelector('.latency')).toBeNull();
    expect(container.querySelector('.http')?.getAttribute('title')).toBe('GET /');
  });

  test('formatL7Latency returns null for requests or non-positive latency', () => {
    expect(
      formatL7Latency({
        type: L7FlowType.Request,
        latencyNs: 1000,
      }),
    ).toBeNull();

    expect(
      formatL7Latency({
        type: L7FlowType.Response,
        latencyNs: 0,
      }),
    ).toBeNull();

    expect(
      formatL7Latency({
        type: L7FlowType.Response,
        latencyNs: 400,
      }),
    ).toBe('400 ns');
  });
});
