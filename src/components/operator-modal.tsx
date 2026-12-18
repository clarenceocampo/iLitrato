import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { BoothFonts, Colors } from '@/constants/theme';
import { MAX_PIN_ATTEMPTS, useGuestSession } from '@/state/guest-session';

const PIN_AUTO_CLOSE_MS = 15000;
const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['Clear', '0', '⌫'],
] as const;

export function OperatorModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const router = useRouter();
  const { unlockOperator, pinLockoutUntil, failedPinAttempts, isDefaultOperatorPin } = useGuestSession();

  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const lockoutSeconds = pinLockoutUntil && pinLockoutUntil > now ? Math.ceil((pinLockoutUntil - now) / 1000) : 0;

  useEffect(() => {
    if (!visible || !pinLockoutUntil) return undefined;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [visible, pinLockoutUntil]);

  useEffect(() => {
    if (!visible) return undefined;
    const timer = setTimeout(() => {
      setPinInput('');
      setPinError(null);
      onClose();
    }, PIN_AUTO_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [visible, pinInput, onClose]);

  const handleClose = () => {
    setPinInput('');
    setPinError(null);
    onClose();
  };

  const handleKeyPress = (key: string) => {
    if (lockoutSeconds > 0) return;
    setPinError(null);
    if (key === 'Clear') {
      setPinInput('');
      return;
    }
    if (key === '⌫') {
      setPinInput((prev) => prev.slice(0, -1));
      return;
    }
    if (pinInput.length >= 4) return;
    const nextPin = `${pinInput}${key}`;
    setPinInput(nextPin);

    if (nextPin.length === 4) {
      if (unlockOperator(nextPin)) {
        setPinInput('');
        onClose();
        router.push('/operator');
      } else {
        const remaining = MAX_PIN_ATTEMPTS - (failedPinAttempts + 1);
        setPinError(
          remaining <= 0
            ? 'Too many attempts. Operator access temporarily locked.'
            : `Incorrect PIN. ${remaining} attempt${remaining === 1 ? '' : 's'} left.`
        );
        setPinInput('');
      }
    }
  };

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={handleClose}>
      <View style={styles.backdrop}>
        <View accessibilityRole="alert" style={styles.card}>
          <Text style={styles.eyebrow}>OPERATOR ACCESS</Text>
          <Text style={styles.title}>Enter Operator PIN</Text>
          <Text style={styles.subtitle}>
            {lockoutSeconds > 0
              ? `Locked for ${lockoutSeconds}s due to failed attempts.`
              : isDefaultOperatorPin
                ? 'Default PIN: 1234 (change in Booth Settings). Closes if idle.'
                : 'Enter your 4-digit PIN. Closes automatically if idle.'}
          </Text>

          <View style={styles.pinDots} accessibilityLabel={`Entered ${pinInput.length} of 4 digits`}>
            {[0, 1, 2, 3].map((index) => (
              <View key={index} style={[styles.pinDot, index < pinInput.length && styles.pinDotFilled]} />
            ))}
          </View>

          {pinError ? <Text style={styles.errorText}>{pinError}</Text> : null}

          <View style={styles.keypad}>
            {KEYPAD_ROWS.map((row, rowIndex) => (
              <View key={rowIndex} style={styles.keypadRow}>
                {row.map((key) => (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    accessibilityLabel={key === '⌫' ? 'Delete digit' : key}
                    onPress={() => handleKeyPress(key)}
                    style={({ pressed }) => [styles.keyButton, pressed && styles.pressed]}>
                    <Text style={[styles.keyText, (key === 'Clear' || key === '⌫') && styles.keySecondaryText]}>{key}</Text>
                  </Pressable>
                ))}
              </View>
            ))}
          </View>

          <Pressable accessibilityRole="button" onPress={handleClose} style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(20,20,22,0.52)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    padding: 24,
    gap: 12,
  },
  eyebrow: { color: '#75674F', fontFamily: BoothFonts.mono, fontSize: 10, letterSpacing: 1 },
  title: { color: Colors.light.text, fontFamily: BoothFonts.display, fontSize: 25, lineHeight: 31 },
  subtitle: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 13, lineHeight: 19 },
  pinDots: { flexDirection: 'row', justifyContent: 'center', gap: 14, paddingVertical: 8 },
  pinDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderColor: Colors.light.border, backgroundColor: '#FFFFFF' },
  pinDotFilled: { borderColor: Colors.light.primary, backgroundColor: Colors.light.primary },
  errorText: { color: '#8A1C1C', fontFamily: BoothFonts.bodyMedium, fontSize: 12, textAlign: 'center' },
  keypad: { gap: 8, marginTop: 4 },
  keypadRow: { flexDirection: 'row', gap: 8 },
  keyButton: {
    flex: 1,
    minHeight: 50,
    borderRadius: 14,
    backgroundColor: Colors.light.backgroundElement,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 18 },
  keySecondaryText: { fontSize: 13, color: Colors.light.textSecondary },
  cancelButton: {
    minHeight: 46,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: Colors.light.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  cancelText: { color: Colors.light.textSecondary, fontFamily: BoothFonts.bodyMedium, fontSize: 13 },
  pressed: { opacity: 0.72 },
});
