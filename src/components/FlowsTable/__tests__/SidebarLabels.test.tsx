import React from 'react';
import { fireEvent } from '@testing-library/dom';
import { act } from '@testing-library/react';

import { FlowsTableSidebar } from '~/components/FlowsTable/Sidebar';

import { Flow } from '~/domain/flows';
import { HubbleFlow } from '~/domain/hubble';
import { Filters, FilterDirection, FilterEntry } from '~/domain/filtering';
import { KV } from '~/domain/misc';

import { data, render } from '~/testing';

const hubbleFlow: HubbleFlow = {
  ...data.flows.hubbleOne,
  source: {
    ...data.flows.hubbleOne.source!,
    labels: ['k8s:app.kubernetes.io/component=server', 'app=Sender'],
  },
};

const renderSidebar = (filters: Filters, onLabelClick = jest.fn()) => {
  let container: HTMLElement | null = null;

  act(() => {
    container = render(
      <FlowsTableSidebar
        flow={new Flow(hubbleFlow)}
        filters={filters}
        onClose={jest.fn()}
        onLabelClick={onLabelClick}
      />,
    ).container;
  });

  return container!;
};

const sourceLabelElements = (container: HTMLElement) => {
  const title = Array.from(container.querySelectorAll('.title')).find(
    el => el.textContent === 'Source labels',
  );

  return Array.from(title!.nextElementSibling!.querySelectorAll('.label'));
};

describe('FlowsTableSidebar', () => {
  test('visual', () => {
    const container = renderSidebar(Filters.fromObject(Filters.defaultObject()));
    const texts = sourceLabelElements(container).map(el => el.textContent);

    expect(texts).toEqual(['k8s:app.kubernetes.io/component=server', 'app=Sender']);
  });

  test('interactions', () => {
    const onLabelClick = jest.fn<void, [KV?, FilterDirection?]>();
    const container = renderSidebar(Filters.fromObject(Filters.defaultObject()), onLabelClick);

    const [qualified] = sourceLabelElements(container);
    fireEvent.click(qualified);

    expect(onLabelClick).toHaveBeenCalledTimes(1);
    const [label, direction] = onLabelClick.mock.calls[0];
    expect(direction).toBe(FilterDirection.From);
    expect(FilterEntry.newLabel(`${label!.key}=${label!.value}`).query).toBe(qualified.textContent);
  });

  test('selected', () => {
    const filter = FilterEntry.parse('from:label=k8s:app.kubernetes.io/component=server')!;
    const container = renderSidebar(
      Filters.fromObject({ ...Filters.defaultObject(), filters: [filter] }),
    );

    const selected = sourceLabelElements(container).filter(el => el.classList.contains('selected'));

    expect(selected.map(el => el.textContent)).toEqual([filter.query]);
  });
});
