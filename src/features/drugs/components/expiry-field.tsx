import { useState, type Ref } from 'react';

import { FormField, FormInput, type FormInputHandle } from '@/components/ui/form';
import { IconButton } from '@/components/ui/icon-button';
import { Text } from '@/components/ui/text';
import type { ThemeColor } from '@/constants/theme';
import { ExpiryPicker } from '@/features/drugs/components/expiry-picker';
import { STATUS_TONES } from '@/features/drugs/components/status-pill';
import {
  expandShortYear,
  expiryTextFromISO,
  formatExpiryDigits,
  parseExpiryText,
} from '@/features/drugs/expiry-text';
import { useToday } from '@/features/drugs/hooks';
import { describeExpiry, getDrugStatus } from '@/features/drugs/status';
import { addDays, parseISODate } from '@/lib/dates';
import { useI18n } from '@/i18n';

type ExpiryFieldProps = {
  value: string | null;
  onChange: (iso: string | null) => void;
  error?: string;
  /** Called when the user presses the keyboard's return key. */
  onSubmitEditing?: () => void;
  ref?: Ref<FormInputHandle | null>;
};

/**
 * Type the expiry as printed on the pack ("03/2027" or "15/03/2027"), or pick it from a
 * calendar. A month/year means the last day of that month.
 */
export function ExpiryField({ value, onChange, error, onSubmitEditing, ref }: ExpiryFieldProps) {
  const today = useToday();
  const { t } = useI18n();
  const [text, setText] = useState(() => (value ? expiryTextFromISO(value) : ''));
  const [focused, setFocused] = useState(false);
  const [touched, setTouched] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [syncedValue, setSyncedValue] = useState(value);

  // Value changed from outside (calendar, copied from another row): show it.
  if (value !== syncedValue) {
    setSyncedValue(value);
    if (value !== parseExpiryText(text)) setText(value ? expiryTextFromISO(value) : '');
  }

  const handleText = (next: string) => {
    let digits = next.replace(/\D/g, '');
    // Backspace over a slash removes the digit before it too.
    if (next.length < text.length && digits === text.replace(/\D/g, '')) {
      digits = digits.slice(0, -1);
    }
    const formatted = formatExpiryDigits(digits);
    setText(formatted);
    const iso = parseExpiryText(formatted);
    setSyncedValue(iso);
    if (iso !== value) onChange(iso);
  };

  const incomplete = touched && !focused && text.length > 0 && !value;
  const shownError = incomplete ? t.expiryField.invalid : error;

  const status = value
    ? getDrugStatus({ name: '', expirationDate: value, quantity: 999 }, today)
    : null;
  const hintColor: ThemeColor =
    status === 'expired' || status === 'expiringSoon' ? STATUS_TONES[status].fg : 'textSecondary';

  return (
    <>
      <FormField
        label={t.expiryField.label}
        optional
        error={shownError}
        focused={focused}
        hint={
          value ? (
            <Text variant="footnote" color={hintColor}>
              {describeExpiry(value, today, t)}
            </Text>
          ) : focused ? (
            t.expiryField.focusHint
          ) : undefined
        }
        trailing={
          <IconButton
            icon="calendar"
            variant="tonal"
            size={40}
            iconSize={20}
            onPress={() => setPickerOpen(true)}
            accessibilityLabel={t.expiryField.pickA11y}
          />
        }
      >
        <FormInput
          ref={ref}
          value={text}
          onChangeText={handleText}
          placeholder={t.expiryField.placeholder}
          keyboardType="number-pad"
          returnKeyType={onSubmitEditing ? 'next' : 'done'}
          onSubmitEditing={() => {
            const expanded = expandShortYear(text);
            if (expanded !== text) handleText(expanded);
            onSubmitEditing?.();
          }}
          submitBehavior={onSubmitEditing ? 'submit' : undefined}
          maxLength={10}
          accessibilityLabel={t.expiryField.label}
          accessibilityHint={t.expiryField.inputHint}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            setTouched(true);
            const expanded = expandShortYear(text);
            if (expanded !== text) handleText(expanded);
          }}
        />
      </FormField>

      <ExpiryPicker
        open={pickerOpen}
        initial={value ? parseISODate(value) : addDays(today, 365)}
        onClose={() => setPickerOpen(false)}
        onPick={(iso) => {
          setSyncedValue(iso);
          setText(expiryTextFromISO(iso));
          onChange(iso);
        }}
      />
    </>
  );
}
