import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { CreateTransactionForm } from '../components/create-transaction-form';
import { TransactionType } from '../store/transactionStore';

export default function AddTransactionScreen() {
  const params = useLocalSearchParams<{ editId?: string; type?: TransactionType }>();

  return <CreateTransactionForm initialType={params.type} editId={params.editId} />;
}
