import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { PantryRepository } from '../data/repositories/pantryRepository';
import { UserRepository } from '../data/repositories/userRepository';
import { planPantryDeductions } from '../core/utils/pantryUsage';
import { Storage } from '../data/storage';
import { STORAGE_KEYS } from '../core/constants';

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

  useEffect(() => {
    let mounted = true;
    (async () => {
      const saved = await Storage.getItem(STORAGE_KEYS.UNDO);
      if (!mounted || !Array.isArray(saved?.items)) return;
      undoSnapshot.current = saved;
      setCanUndo(true);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const remember = useCallback(async () => {
    undoSnapshot.current = { items: await PantryRepository.getAll(), entryId: null };
    await Storage.setItem(STORAGE_KEYS.UNDO, undoSnapshot.current);
  }, []);

  const publishUndo = useCallback(async (entryId) => {
    if (!undoSnapshot.current) return;
    if (entryId) undoSnapshot.current = { ...undoSnapshot.current, entryId };
    await Storage.setItem(STORAGE_KEYS.UNDO, undoSnapshot.current);
    setCanUndo(true);
  }, []);

  const undo = useCallback(async () => {
    if (!undoSnapshot.current) return null;
    const entryId = undoSnapshot.current.entryId || null;
    await PantryRepository.replaceAll(undoSnapshot.current.items);
    undoSnapshot.current = null;
    await Storage.removeItem(STORAGE_KEYS.UNDO);
    setCanUndo(false);
    await refresh();
    return entryId;
  }, [refresh]);

  const addItem = useCallback(async (itemData) => {
    await remember();
    const item = { ...itemData, id: itemData.id || generateId() };
    await PantryRepository.save(item);
    await refresh();
    await publishUndo();
    return item;
  }, [publishUndo, refresh, remember]);

  const updateItem = useCallback(async (id, updates) => {
    const existing = await PantryRepository.getById(id);
    if (!existing) return null;
    await remember();
    const item = { ...existing, ...updates };
    await PantryRepository.save(item);
    await refresh();
    await publishUndo();
    return item;
  }, [publishUndo, refresh, remember]);

  const deleteItem = useCallback(async (id) => {
    await remember();
    await PantryRepository.delete(id);
    await refresh();
    await publishUndo();
  }, [publishUndo, refresh, remember]);

  const applyUsage = useCallback(async (usage, options = {}) => {
    const current = await PantryRepository.getAll();
    const plans = planPantryDeductions(current, usage);
    if (!plans.length) return plans;
    await remember();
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
    if (options.publish !== false) await publishUndo();
    return plans;
  }, [publishUndo, refresh, remember]);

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
    publishUndo,
    canUndo,
    addItems,
    canScan,
    useScan,
  };
}
