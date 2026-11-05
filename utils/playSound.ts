import { Audio } from 'expo-av';
import { useThemeStore } from '../store/themeStore';

let incomeSound: Audio.Sound | null = null;
let expenseSound: Audio.Sound | null = null;

/** Check if sounds are enabled before playing. */
export function isSoundEnabled(): boolean {
  try {
    // Read the zustand store directly (works outside React components)
    const state = useThemeStore.getState();
    return state.soundEnabled;
  } catch {
    return true;
  }
}

/** Play a sound effect based on transaction type. Income → trx.mp3, Expense → spent.mp3. */
export async function playTransactionSound(type: 'income' | 'expense') {
  if (!isSoundEnabled()) return;

  try {
    const isExpense = type === 'expense';
    const soundRef = isExpense ? expenseSound : incomeSound;

    if (soundRef) {
      await soundRef.replayAsync();
      return;
    }

    const source = isExpense
      ? require('../assets/spent.mp3')
      : require('../assets/trx.mp3');

    const { sound: newSound } = await Audio.Sound.createAsync(source, {
      shouldPlay: true,
    });

    if (isExpense) {
      expenseSound = newSound;
    } else {
      incomeSound = newSound;
    }

    newSound.setOnPlaybackStatusUpdate((status) => {
      if (status.isLoaded && status.didJustFinish) {
        // Leave loaded for replay
      }
    });
  } catch (e) {
    console.warn('Failed to play transaction sound', e);
  }
}
