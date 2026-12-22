import { EDIT_ACTIONS } from './actions-edit.mjs';
import { RUN_ACTIONS } from './actions-run.mjs';
import { CHAOS_ACTIONS, CREATE_ACTIONS, KEYBOARD_ACTIONS } from './actions-other.mjs';

const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };

export const PERSONAS = [
  { id: 'first-timer', title: 'First-timer making new maps', actions: CREATE_ACTIONS, steps: 6 },
  { id: 'prepper', title: 'GM preparing a map', imports: true, actions: EDIT_ACTIONS, steps: 25, backup: true },
  { id: 'runner', title: 'GM running a session with a player screen', imports: true, session: true, actions: RUN_ACTIONS, steps: 30 },
  { id: 'phone-prepper', title: 'GM preparing a map on a phone', imports: true, actions: EDIT_ACTIONS, steps: 15, context: PHONE },
  { id: 'phone-runner', title: 'GM running a session on a phone', imports: true, session: true, actions: RUN_ACTIONS, steps: 15, context: PHONE },
  { id: 'keyboard', title: 'GM using only the keyboard', imports: true, actions: KEYBOARD_ACTIONS, steps: 30 },
  { id: 'chaos', title: 'Someone clicking everything', imports: true, actions: CHAOS_ACTIONS, steps: 60 },
];
