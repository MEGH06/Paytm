import React from 'react';
import { router } from 'expo-router';
import { Card, FlowScreen, T, Timeline, color, dateLabel, space } from '@paytm-clone/ui';
import type { Step } from '@paytm-clone/ui';
import { useApi } from '../../lib/useApi';

type App = { id: string; name: string; at: string; steps: Step[] };

export default function CardStatus() {
  const { data } = useApi<{ applications: App[] }>('/c/cards');
  const a = data?.applications[0];
  return (
    <FlowScreen title="Application Status" onBack={() => router.back()}>
      {a ? (
        <Card>
          <T size="base" weight="semibold">
            {a.name}
          </T>
          <T size="sm" color={color.textSecondary} style={{ marginBottom: space[5] }}>
            Application {a.id} · {dateLabel(a.at)}
          </T>
          <Timeline steps={a.steps} />
        </Card>
      ) : (
        <T size="md" color={color.textSecondary}>
          No card applications yet
        </T>
      )}
    </FlowScreen>
  );
}
