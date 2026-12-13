import { create } from 'zustand';

interface TxFormState {
  visible: boolean;
  editId?: string;
  open: (editId?: string) => void;
  close: () => void;
}

/** Opens the create/edit transaction form inside the tab layout. */
export const useTxFormStore = create<TxFormState>(set => ({
  visible: false,
  editId: undefined,
  open: editId => set({ visible: true, editId }),
  close: () => set({ visible: false, editId: undefined }),
}));
