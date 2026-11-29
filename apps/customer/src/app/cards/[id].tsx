import React, { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, CheckList, FlowScreen, KeyValue, T, api, color, space } from '@paytm-clone/ui';
import { useApi } from '../../lib/useApi';
import { CardArt } from '../../components/CardArt';
import type { CC } from './index';

export default function CardDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useApi<{ cards: CC[] }>('/c/cards');
  const card = data?.cards.find((c) => c.id === id);
  const [busy, setBusy] = useState(false);

  const apply = async () => {
    if (!card) return;
    setBusy(true);
    try {
      await api.post('/c/cards/apply', { cardId: card.id, name: card.name });
      router.replace('/cards/status');
    } finally {
      setBusy(false);
    }
  };

  return (
    <FlowScreen title={card?.name || 'Card'} onBack={() => router.back()} footer={<Button title="Apply for Card" loading={busy} disabled={!card} onPress={apply} />}>
      {card ? (
        <>
          <View style={{ alignItems: 'center' }}>
            <CardArt id={card.id} name={card.name} issuer={card.issuer} width={300} />
          </View>
          <Card>
            <CheckList items={card.perks} />
          </Card>
          <Card>
            <KeyValue k="Annual fee" v={card.feeLabel} />
            <KeyValue k="Rewards" v={card.rewards} />
            <KeyValue k="Welcome benefit" v={card.welcome} />
            <KeyValue k="Issued by" v={card.issuer} />
          </Card>
          <T size="xs" color={color.textMuted} align="center" style={{ marginHorizontal: space[4] }}>
            The bank decides on your application. Applying here does not affect your credit score.
          </T>
        </>
      ) : null}
    </FlowScreen>
  );
}
