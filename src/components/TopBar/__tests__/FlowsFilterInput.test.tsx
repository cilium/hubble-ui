import React from 'react';
import { act, render } from '@testing-library/react';

import { FlowsFilterInput } from '~/components/TopBar/FlowsFilterInput';
import { FilterEntry } from '~/domain/filtering';

describe('FlowsFilterInput', () => {
  test.each([
    ['to:label=k8s:app.kubernetes.io/component=server', 'k8s:app.kubernetes.io/component=server'],
    ['from:label=k8s:example.com/Role=Sender', 'k8s:example.com/Role=Sender'],
    ['label=app=frontend', 'app=frontend'],
    ['to:ip=10.0.0.22', '10.0.0.22'],
  ])('%s', async (input, expected) => {
    let container!: HTMLElement;
    await act(async () => {
      container = render(<FlowsFilterInput filters={[FilterEntry.parse(input)!]} />).container;
    });

    expect(container.querySelector('.query')?.textContent).toBe(expected);
  });
});
