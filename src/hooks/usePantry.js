import { useState, useCallback, useMemo, useRef } from 'react';
import { PantryRepository } from '../data/repositories/pantryRepository';
import { UserRepository } from '../data/repositories/userRepository';
import { planPantryDeductions } from '../core/utils/pantryUsage';

let seedCounter = 0;
function generateId() {
  seedCounter += 1;
  return `${Date.now().toString(36)}-${seedCounter}`;
}

export function usePantry() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const hasLoaded = useRef(false);
  const undoSnapshot = useRef(null);
  const [canUndo, setCanUndo] = useState(false);

  const refresh = useCallback(async () => {
    if (!hasLoaded.current) setLoading(true);
    const data = await PantryRepository.getAll();
    setItems(data);
    hasLoaded.current = true;
    setLoading(false);
  }, []);

  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return items;
    const q = searchQuery.toLowerCase();
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  const remember = useCallback(async () => {
    undoSnapshot.current = await PantryRepository.getAll();
    setCanUndo(true);
  }, []);

  const undo = useCallback(async () => {
    if (!undoSnapshot.current) return false;
    await PantryRepository.replaceAll(undoSnapshot.current);
    undoSnapshot.current = null;
    setCanUndo(false);
    await refresh();
    return true;
  }, [refresh]);

  const addItem = useCallback(async (itemData) => {
    await remember();
    const item = { ...itemData, id: itemData.id || generateId() };
    await PantryRepository.save(item);
    await refresh();
    return item;
  }, [refresh, remember]);

  const updateItem = useCallback(async (id, updates) => {
    await remember();
    const existing = await PantryRepository.getById(id);
    if (!existing) return null;
    const item = { ...existing, ...updates };
    await PantryRepository.save(item);
    await refresh();
    return item;
  }, [refresh, remember]);

  const deleteItem = useCallback(async (id) => {
    await remember();
    await PantryRepository.delete(id);
    await refresh();
  }, [refresh, remember]);

  const applyUsage = useCallback(async (usage) => {
    await remember();
    const current = await PantryRepository.getAll();
    const plans = planPantryDeductions(current, usage);
    for (const plan of plans) {
      if (plan.type === 'delete') {
        await PantryRepository.delete(plan.id);
      } else {
        const existing = await PantryRepository.getById(plan.id);
        if (existing) {
          await PantryRepository.save({ ...existing, quantity: plan.quantity });
        }
      }
    }
    await refresh();
    return plans;
  }, [refresh, remember]);

  const addItems = useCallback(async (itemsData) => {
    for (const data of itemsData) {
      const item = { ...data, id: generateId() };
      await PantryRepository.save(item);
    }
    await refresh();
  }, [refresh]);

  const canScan = useCallback(async () => {
    return await UserRepository.canScan();
  }, []);

  const useScan = useCallback(async () => {
    await UserRepository.incrementScanQuota();
  }, []);

  return {
    items,
    filteredItems,
    loading,
    searchQuery,
    setSearchQuery,
    refresh,
    addItem,
    updateItem,
    deleteItem,
    applyUsage,
    undo,
    canUndo,
    addItems,
    canScan,
    useScan,
  };
}
