import React from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Car, ChevronRight, CreditCard, FileText, HeartPulse, IdCard, Plus, ScrollText } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Card, Divider, FlowScreen, SimulatedNote, T, color, radius, space } from '@paytm-clone/ui';
import type { DocSummary } from '../../lib/intel';
import { useApi } from '../../lib/useApi';

const ICON: Record<string, LucideIcon> = { 'Health policy': HeartPulse, 'Motor policy': Car, 'Loan agreement': ScrollText, 'Card statement': CreditCard, Identity: IdCard };

export default function Docs() {
  const { data } = useApi<{ docs: DocSummary[] }>('/c/intel/docs');
  return (
    <FlowScreen title="My Documents" subtitle="Policies, loan papers and statements, explained" onBack={() => router.back()}>
      <Card style={{ backgroundColor: color.cyanTint }}>
        <T size="base" weight="semibold">
          Ask any document a question
        </T>
        <T size="sm" color={color.textSecondary} style={{ marginTop: 2 }}>
          Get a plain-language summary, the fees and exclusions that matter, and answers that point to the exact section.
        </T>
      </Card>
      <Card padded={false}>
        {(data?.docs || []).map((d, i) => {
          const Icon = ICON[d.kind] || FileText;
          return (
            <View key={d.id}>
              {i ? <Divider inset={64} /> : null}
              <Pressable onPress={() => router.push(`/docs/${d.id}`)} style={({ pressed }) => [styles.row, pressed && { backgroundColor: color.surfaceSunken }]}>
                <View style={styles.icon}>
                  <Icon size={20} color={color.navy} strokeWidth={1.75} />
                </View>
                <View style={{ flex: 1 }}>
                  <T size="base" weight="medium" numberOfLines={1}>
                    {d.title}
                  </T>
                  <T size="sm" color={color.textSecondary} numberOfLines={1}>
                    {d.issuer} · {d.pages} {d.pages === 1 ? 'page' : 'pages'}
                  </T>
                  <T size="sm" numberOfLines={2} style={{ marginTop: space[1] }}>
                    {d.summary}
                  </T>
                </View>
                <ChevronRight size={18} color={color.textMuted} />
              </Pressable>
            </View>
          );
        })}
      </Card>
      <Pressable
        style={styles.add}
        onPress={() => Alert.alert('Add a document', 'Uploading from your phone and DigiLocker is coming soon.')}
      >
        <Plus size={18} color={color.navy} />
        <T size="md" weight="semibold" color={color.navy}>
          Upload or fetch from DigiLocker
        </T>
      </Pressable>
      <SimulatedNote text="Answers quote your document and never guess beyond it." />
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space[3], padding: space[4], alignItems: 'center' },
  icon: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.cyanTint, alignItems: 'center', justifyContent: 'center' },
  add: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[2], height: 48, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: color.navy },
});
