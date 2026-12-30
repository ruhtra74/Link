/**
 * Saisie d'un montant en FCFA (ou d'un nombre entier) : clavier numérique, séparateur des
 * milliers pendant la frappe, unité affichée dans le champ.
 */
import { forwardRef } from 'react';
import type { TextInputInstance } from 'react-native';

import { formatNumber, parseAmount } from '../lib/format';
import { TextField, type TextFieldProps } from './TextField';

export interface AmountFieldProps extends Omit<TextFieldProps, 'value' | 'onChange' | 'onChangeText' | 'keyboardType' | 'suffix'> {
  value: number | null;
  onChange(value: number | null): void;
  /** Unité ; « FCFA » par défaut. */
  unit?: string;
}

export const AmountField = forwardRef<TextInputInstance, AmountFieldProps>(function AmountField({ value, onChange, unit = 'FCFA', ...rest }, ref) {
  return (
    <TextField
      ref={ref}
      {...rest}
      value={value == null ? '' : formatNumber(value)}
      onChangeText={(text) => onChange(parseAmount(text))}
      keyboardType="number-pad"
      suffix={unit}
    />
  );
});
