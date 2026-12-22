import { isDevice } from 'expo-device';
import { useKeepAwake } from 'expo-keep-awake';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AlprCameraView, useCameraPermissions, type DetectedPlate } from 'react-native-alpr';
import { ARRIVALS, type Arrival } from './src/arrivals';
import { judge, withCooldown, type Verdict } from './src/gate';
import { openGate } from './src/openGate';
import { useAllowlist } from './src/useAllowlist';

const OPEN_MS = 8000;

const MESSAGES: Record<Verdict, { title: string; detail: string; color: string }> = {
  waiting: { title: 'Waiting for a car', detail: 'Nothing is being saved.', color: '#8B949E' },
  allowed: { title: 'Welcome home', detail: 'This car is on your list.', color: '#3DDC84' },
  unknown: { title: 'Not on the list', detail: 'Plate ignored. Nothing was saved.', color: '#FFB020' },
};

export default function App() {
  useKeepAwake();
  const [permission, requestPermission] = useCameraPermissions();
  const { plates, allowed, add, remove } = useAllowlist();
  const [verdict, setVerdict] = useState<Verdict>('waiting');
  const [isOpen, setIsOpen] = useState(false);
  const [arrival, setArrival] = useState<Arrival | null>(null);
  const [draft, setDraft] = useState('');
  const [inForeground, setInForeground] = useState(true);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      setInForeground(state === 'active');
      if (state !== 'active') setVerdict('waiting');
    });
    return () => subscription.remove();
  }, []);

  const open = useMemo(
    () =>
      withCooldown(() => {
        setIsOpen(true);
        closeTimer.current = setTimeout(() => setIsOpen(false), OPEN_MS);
        openGate().catch(() => setIsOpen(false));
      }, OPEN_MS),
    []
  );

  const onPlates = (seen: DetectedPlate[]) => {
    const next = judge(seen, allowed);
    setVerdict(next);
    if (next === 'allowed') open();
  };

  const submit = (text: string) => {
    add(text);
    setDraft('');
  };

  const message = MESSAGES[verdict];
  const canScan = isDevice ? permission?.granted : arrival !== null;

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <StatusBar style="light" />
      <View style={styles.camera}>
        {canScan && inForeground ? (
          <AlprCameraView
            style={StyleSheet.absoluteFill}
            mockImage={!isDevice && arrival ? ARRIVALS[arrival] : undefined}
            onPlates={onPlates}
          />
        ) : inForeground && (
          <View style={styles.placeholder}>
            {isDevice ? (
              <Button label="Allow camera" onPress={requestPermission} />
            ) : (
              <Text style={styles.muted}>No camera here. Pick an arrival below.</Text>
            )}
          </View>
        )}
      </View>

      <ScrollView style={styles.panel} contentContainerStyle={styles.panelContent} keyboardShouldPersistTaps="handled">
        <View style={styles.status}>
          <View style={styles.statusText}>
            <Text style={[styles.title, { color: message.color }]}>{message.title}</Text>
            <Text style={styles.muted}>{message.detail}</Text>
          </View>
          <Text style={[styles.badge, isOpen ? styles.badgeOpen : styles.badgeClosed]}>
            {isOpen ? 'GATE OPEN' : 'GATE CLOSED'}
          </Text>
        </View>

        {!isDevice && (
          <View style={styles.row}>
            {(Object.keys(ARRIVALS) as Arrival[]).map((name) => (
              <Button key={name} label={name} active={arrival === name} onPress={() => setArrival(name)} />
            ))}
          </View>
        )}

        <Text style={styles.heading}>Cars you expect</Text>
        {plates.length === 0 && <Text style={styles.muted}>Add your first plate.</Text>}
        {plates.map((plate) => (
          <View key={plate} style={styles.plateRow}>
            <Text style={styles.plate}>{plate}</Text>
            <Pressable onPress={() => remove(plate)} hitSlop={12} accessibilityLabel={`Remove ${plate}`}>
              <Text style={styles.remove}>Remove</Text>
            </Pressable>
          </View>
        ))}
        <View style={styles.row}>
          <TextInput
            style={styles.input}
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={(event) => submit(event.nativeEvent.text)}
            placeholder="Plate number"
            placeholderTextColor="#6E7681"
            autoCapitalize="characters"
            autoCorrect={false}
          />
          <Button label="Add" onPress={() => submit(draft)} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Button({ label, onPress, active }: { label: string; onPress: () => void; active?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={[styles.button, active && styles.buttonActive]}>
      <Text style={[styles.buttonLabel, active && styles.buttonLabelActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0B0D0E' },
  camera: { flex: 1.15, backgroundColor: '#15181A' },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  panel: { flex: 1 },
  panelContent: { padding: 20, paddingBottom: 40, gap: 14 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  statusText: { flex: 1, gap: 2 },
  title: { fontSize: 24, fontWeight: '700' },
  muted: { color: '#8B949E', fontSize: 15 },
  badge: { overflow: 'hidden', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7, fontSize: 13, fontWeight: '700' },
  badgeOpen: { backgroundColor: '#3DDC84', color: '#06210F' },
  badgeClosed: { backgroundColor: '#22272B', color: '#C9D1D9' },
  heading: { color: '#F0F3F6', fontSize: 17, fontWeight: '600', marginTop: 6 },
  row: { flexDirection: 'row', gap: 10 },
  plateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  plate: { color: '#F0F3F6', fontSize: 18, fontWeight: '600', letterSpacing: 1 },
  remove: { color: '#FF7B72', fontSize: 15 },
  input: { flex: 1, borderRadius: 10, backgroundColor: '#15181A', color: '#F0F3F6', fontSize: 17, paddingHorizontal: 14 },
  button: { borderRadius: 10, backgroundColor: '#22272B', paddingHorizontal: 18, paddingVertical: 12 },
  buttonActive: { backgroundColor: '#FFD60A' },
  buttonLabel: { color: '#F0F3F6', fontSize: 16, fontWeight: '600' },
  buttonLabelActive: { color: '#1C1C1E' },
});
