import React from 'react';
import { render } from '@testing-library/react';

import { EndpointCardLabels } from '~/components/ServiceMapCard/EndpointCardLabels';
import { Labels } from '~/domain/labels';

describe('EndpointCardLabels', () => {
  test('visual', () => {
    const labels = Labels.labelsToKV([
      'k8s:app.kubernetes.io/component=server',
      'k8s:io.kubernetes.pod.namespace=default',
      'app=frontend',
    ]);

    const { container } = render(<EndpointCardLabels labels={labels} />);
    const texts = Array.from(container.querySelectorAll('.label')).map(el => el.textContent);

    expect(texts).toEqual([
      'k8s:app.kubernetes.io/component=server',
      'k8s:io.kubernetes.pod.namespace=default',
      'app=frontend',
    ]);
  });
});
