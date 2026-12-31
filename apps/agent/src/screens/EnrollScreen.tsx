import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Platform, KeyboardAvoidingView, ActivityIndicator,
} from 'react-native';
import { mdmService } from '../services/mdm.service';

/**
 * One-time device pairing. The admin generates a pairing code on the dashboard
 * (shown as a QR with the code under it); here the phone finishes enrolment with
 * that code and receives its device token.
 *
 * On a fully-managed (device-owner) phone the code arrives through MDM
 * provisioning, so this screen can be pre-filled or skipped. The paste field is
 * the fallback. A camera QR scan can be added later with a vision-camera module.
 */
export function EnrollScreen({ onEnrolled }: { onEnrolled: () => void }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pair = async () => {
    const token = code.trim();
    if (token.length < 32) {
      setError('Le code de jumelage est incomplet.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await mdmService.enroll(token);
      onEnrolled();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Jumelage échoué');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.card}>
        <Text style={styles.title}>Jumeler l&apos;appareil</Text>
        <Text style={styles.subtitle}>
          Saisissez le code affiché sur le tableau de bord, ou scannez le QR.
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Code de jumelage"
          placeholderTextColor="#64748b"
          value={code}
          onChangeText={setCode}
          autoCapitalize="none"
          autoCorrect={false}
          multiline
        />

        {error ? (
          <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View>
        ) : null}

        <TouchableOpacity style={[styles.button, busy && styles.buttonDisabled]} onPress={pair} disabled={busy}>
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Jumeler</Text>}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#0f172a' },
  card: { backgroundColor: '#1e293b', borderRadius: 16, padding: 24 },
  title: { fontSize: 24, fontWeight: '700', color: '#f8fafc', textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#94a3b8', textAlign: 'center', marginTop: 8, marginBottom: 20 },
  input: {
    backgroundColor: '#0f172a', borderRadius: 10, padding: 14, color: '#f8fafc',
    borderWidth: 1, borderColor: '#334155', minHeight: 56,
  },
  errorBox: { backgroundColor: '#7f1d1d55', borderRadius: 8, padding: 10, marginTop: 12 },
  errorText: { color: '#fca5a5', fontSize: 13, textAlign: 'center' },
  button: { backgroundColor: '#2563eb', borderRadius: 10, padding: 16, marginTop: 20, alignItems: 'center' },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
