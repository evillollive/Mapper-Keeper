import type { ButtonHTMLAttributes, ReactNode } from 'react';

// GUI Joe's button states: idle, loading and success. All three labels sit in
// one grid cell, so the button keeps the width of its longest label and the
// buttons beside it don't move. Hidden labels are visibility: hidden, so the
// button's accessible name is always the word on screen (aria-hidden as well,
// so the name is right even where the styles haven't loaded).
export type ButtonState = 'idle' | 'loading' | 'success';

// How long a success word stays before the button goes back to idle.
export const SUCCESS_HOLD_MS = 2000;

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  state?: ButtonState;
  idle: ReactNode;
  loading: ReactNode;
  success: ReactNode;
};

export default function StatefulButton({ state = 'idle', idle, loading, success, className, disabled, ...rest }: Props) {
  return <button {...rest} className={['stateful-button', className].filter(Boolean).join(' ')} data-state={state}
    disabled={disabled || state === 'loading'} aria-busy={state === 'loading' || undefined}>
    <span className="stateful-label stateful-label--idle" aria-hidden={state !== 'idle' || undefined}>{idle}</span>
    <span className="stateful-label stateful-label--loading" aria-hidden={state !== 'loading' || undefined}>
      <span className="stateful-spinner" aria-hidden="true" />{loading}</span>
    <span className="stateful-label stateful-label--success" aria-hidden={state !== 'success' || undefined}>
      <svg className="stateful-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>{success}
    </span>
  </button>;
}
