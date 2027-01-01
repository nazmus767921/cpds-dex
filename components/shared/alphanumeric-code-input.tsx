"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import {
  getLatinCodeCharFromKeyEvent,
  transliterateBanglaCodeInput,
} from "@/domain/people/code-formatter";

export interface AlphanumericCodeInputProps
  extends Omit<React.ComponentProps<"input">, "value" | "onChange"> {
  value: string;
  onValueChange: (nextValue: string) => void;
}

/**
 * Smart alphanumeric code input (Ansar ID, Code No.) built on shadcn Input.
 * Allows operators to type English A-Z / 0-9 codes seamlessly even while a
 * Bangla keyboard (Windows Bangla IME, Avro Phonetic, Borno Khipro/Phonetic,
 * or mobile Bangla keyboard) is still active:
 * 1. Layer 1 (onKeyDown): captures physical KeyA-KeyZ / Digit0-Digit9 / Numpad0-Numpad9
 *    when an OS-level Bangla layout or IME intercepts key output.
 * 2. Layer 2 (onChange / onCompositionEnd): live-transliterates Bangla Unicode
 *    output injected by hook-based keyboards (Avro, Borno) or paste into uppercase [A-Z0-9].
 */
export function AlphanumericCodeInput({
  value,
  onValueChange,
  onKeyDown,
  onCompositionEnd,
  autoCapitalize = "characters",
  autoCorrect = "off",
  spellCheck = false,
  type = "text",
  ...props
}: AlphanumericCodeInputProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;

    const latinChar = getLatinCodeCharFromKeyEvent(e);
    if (!latinChar) return;

    e.preventDefault();

    const input = e.currentTarget;
    const start = input.selectionStart ?? value.length;
    const end = input.selectionEnd ?? value.length;

    const prefix = transliterateBanglaCodeInput(value.slice(0, start));
    const suffix = transliterateBanglaCodeInput(value.slice(end));
    const nextValue = `${prefix}${latinChar}${suffix}`;
    const nextCaret = prefix.length + latinChar.length;

    onValueChange(nextValue);

    requestAnimationFrame(() => {
      if (document.activeElement === input) {
        input.setSelectionRange(nextCaret, nextCaret);
      }
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const raw = input.value;
    const caret = input.selectionStart;
    const nextValue = transliterateBanglaCodeInput(raw);

    onValueChange(nextValue);

    if (caret !== null && raw !== nextValue) {
      const nextCaret = transliterateBanglaCodeInput(raw.slice(0, caret)).length;
      requestAnimationFrame(() => {
        if (document.activeElement === input) {
          input.setSelectionRange(nextCaret, nextCaret);
        }
      });
    }
  };

  const handleCompositionEnd = (
    e: React.CompositionEvent<HTMLInputElement>
  ) => {
    onCompositionEnd?.(e);
    const nextValue = transliterateBanglaCodeInput(e.currentTarget.value);
    if (nextValue !== value) {
      onValueChange(nextValue);
    }
  };

  return (
    <Input
      type={type}
      value={value}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      onCompositionEnd={handleCompositionEnd}
      autoCapitalize={autoCapitalize}
      autoCorrect={autoCorrect}
      spellCheck={spellCheck}
      {...props}
    />
  );
}
