import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { colors, spacing, typography, commonStyles, borderRadius } from '../../core/theme';
import { Card } from '../components/shared/Card';
import { Button } from '../components/shared/Button';
import { EmptyState } from '../components/shared/EmptyState';
import { formatDate, getExpirationStatus, expirationLabel } from '../../core/utils/date';
import { UNITS } from '../../core/constants';
import { getFoodDisplayName, toStoredFoodName } from '../../core/utils/foodNames';
import { formatUnit } from '../../core/utils/units';
import { quantityToGrams } from '../../core/utils/pantryUsage';
import { estimateNutrition } from '../../core/utils/nutrition';
import { VoiceRecognitionService } from '../../services/voice/voiceRecognitionService';
import { GroceryScreenshotRecognizer } from '../../services/vision/groceryScreenshotRecognizer';
import { PackagingScanner } from '../../services/vision/packagingScanner';
import { useLanguage } from '../../hooks/useLanguage';

let seedCounter = 0;
function generateId() {
  seedCounter += 1;
  return `${Date.now().toString(36)}-${seedCounter}`;
}

export function PantryScreen({ items, loading, onAdd, onUpdate, onDelete, onConsume, canScan, useScan, canUndo, onUndo, onRecordIntake, onPublishUndo }) {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [voiceModalVisible, setVoiceModalVisible] = useState(false);
  const [voiceText, setVoiceText] = useState('');
  const [voiceResult, setVoiceResult] = useState(null);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [commandText, setCommandText] = useState('');

  const filteredItems = useMemo(() => {
    const list = !query.trim()
      ? items
      : items.filter((item) => {
          const q = query.toLowerCase();
          const display = getFoodDisplayName(item.name, t).toLowerCase();
          return item.name.toLowerCase().includes(q) || display.includes(q);
        });
    return [...list].sort((a, b) => new Date(a.expirationDate) - new Date(b.expirationDate));
  }, [items, query, t]);

  const openAdd = () => {
    setEditingItem(null);
    setModalVisible(true);
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setModalVisible(true);
  };

  const handleSave = (data) => {
    if (editingItem) {
      onUpdate(editingItem.id, data);
    } else {
      onAdd({ ...data, id: generateId() });
    }
    setModalVisible(false);
  };

  const handleDelete = (item) => {
    Alert.alert(t('delete'), t('deleteItemPrompt', { name: item.name }), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('delete'), style: 'destructive', onPress: () => onDelete(item.id) },
    ]);
  };

  const handleVoice = async () => {
    if (!voiceText.trim()) return;
    setVoiceLoading(true);
    const result = await VoiceRecognitionService.recognize(voiceText);
    setVoiceResult(result);
    setVoiceLoading(false);
  };

  const closeVoice = () => {
    setVoiceModalVisible(false);
    setVoiceText('');
    setVoiceResult(null);
  };

  const openVoice = async (preset = '') => {
    setVoiceResult(null);
    setVoiceText(preset);
    setVoiceModalVisible(true);
    if (!preset.trim()) return;
    setVoiceLoading(true);
    const result = await VoiceRecognitionService.recognize(preset);
    setVoiceResult(result);
    setVoiceLoading(false);
  };

  const handleVoiceSave = async (draft) => {
    if (!draft?.name || !draft.intent || draft.intent === 'unclear') return;
    const storedName = toStoredFoodName(draft.name);
    const quantity = Math.max(0, Number(draft.quantity) || 0);
    if (draft.intent === 'consume') {
      const plans = await onConsume([
        {
          en: storedName,
          aliases: [storedName.toLowerCase(), draft.name.toLowerCase()],
          grams: quantityToGrams(quantity, draft.unit, storedName),
        },
      ], { publish: false });
      closeVoice();
      if (!plans?.length) {
        Alert.alert(t('quickConsume'), t('consumeFailed'));
        return;
      }
      let entryId = null;
      if (draft.countNutrition) {
        const nutrition = estimateNutrition(storedName, quantityToGrams(quantity, draft.unit, storedName), 'g');
        const entry = await onRecordIntake?.({
          foodName: storedName,
          quantity,
          unit: draft.unit,
          ...nutrition,
          confirmed: true,
        });
        entryId = entry?.id || null;
      }
      await onPublishUndo?.(entryId);
      return;
    }
    onAdd({
      id: generateId(),
      name: storedName,
      quantity,
      unit: draft.unit || 'g',
      expirationDate: draft.expirationDate,
    });
    closeVoice();
  };

  const handleUndo = async () => {
    if (!canUndo) return;
    await onUndo?.();
  };

  const handleGroceryScreenshot = async () => {
    const allowed = await canScan();
    if (!allowed) {
      Alert.alert(t('scanQuotaReached'), t('scanQuotaMessage'));
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.8,
    });
    if (result.canceled || !result.assets?.[0]) return;
    await useScan();
    const recognized = await GroceryScreenshotRecognizer.recognize(result.assets[0].uri);
    recognized.filter(isFridgeFood).forEach((item) => onAdd({ ...stripLocation(item), id: generateId() }));
    Alert.alert(t('screenshotScanned'), t('addedItems', { count: recognized.length }));
  };

  const handlePackagingScan = async () => {
    const allowed = await canScan();
    if (!allowed) {
      Alert.alert(t('scanQuotaReached'), t('scanQuotaMessage'));
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.8,
    });
    if (result.canceled || !result.assets?.[0]) return;
    await useScan();
    const scanned = await PackagingScanner.scan(result.assets[0].uri);
    if (isFridgeFood(scanned)) onAdd({ ...stripLocation(scanned), id: generateId() });
    Alert.alert(t('packagingScanned'), t('addedItem', { name: scanned.name }));
  };

  return (
    <SafeAreaView style={commonStyles.screen} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={commonStyles.sectionTitle}>{t('pantry')}</Text>
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color={colors.textTertiary} />
            <TextInput
              style={styles.searchInput}
              placeholder={t('searchIngredients')}
              placeholderTextColor={colors.textTertiary}
              value={query}
              onChangeText={setQuery}
            />
          </View>
          <TouchableOpacity style={styles.addButton} onPress={openAdd}>
            <Ionicons name="add" size={24} color={colors.textInverse} />
          </TouchableOpacity>
        </View>
        <View style={styles.consumeRow}>
          <TextInput
            style={styles.consumeInput}
            placeholder={t('voicePlaceholder')}
            placeholderTextColor={colors.textTertiary}
            value={commandText}
            onChangeText={setCommandText}
            onSubmitEditing={() => openVoice(commandText)}
          />
          <TouchableOpacity style={styles.consumeButton} onPress={() => openVoice(commandText)}>
            <Text style={styles.consumeButtonText}>{t('recognize')}</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={[styles.undoButton, !canUndo && styles.undoButtonIdle]}
          onPress={handleUndo}
          disabled={!canUndo}
        >
          <Text style={[styles.undoButtonText, !canUndo && styles.undoButtonTextIdle]}>{t('undo')}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.list} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {loading ? (
          <Text style={styles.loading}>{t('loading')}</Text>
        ) : filteredItems.length === 0 ? (
          <EmptyState
            icon="basket-outline"
            title={t('emptyPantryTitle')}
            message={t('emptyPantryMessage')}
          >
            <Button title={t('addFirstItem')} onPress={openAdd} />
          </EmptyState>
        ) : (
          filteredItems.map((item) => (
            <PantryItemCard
              key={item.id}
              item={item}
              t={t}
              onEdit={() => openEdit(item)}
              onDelete={() => handleDelete(item)}
            />
          ))
        )}
        <View style={{ height: spacing.lg }} />
      </ScrollView>

      {/* Floating quick actions */}
      <View style={styles.fabRow}>
        <TouchableOpacity style={styles.fabSecondary} onPress={() => openVoice('')}>
          <Ionicons name="mic" size={16} color={colors.sage} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.fabSecondary} onPress={handleGroceryScreenshot}>
          <Ionicons name="receipt-outline" size={16} color={colors.sage} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.fabSecondary} onPress={handlePackagingScan}>
          <Ionicons name="scan-outline" size={16} color={colors.sage} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.fabMain} onPress={openAdd}>
          <Ionicons name="add" size={26} color={colors.textInverse} />
        </TouchableOpacity>
      </View>

      {/* Add/Edit Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <ItemFormModal
          item={editingItem}
          t={t}
          onClose={() => setModalVisible(false)}
          onSave={handleSave}
        />
      </Modal>

      {/* Voice Modal */}
      <Modal visible={voiceModalVisible} animationType="slide" transparent>
        <VoiceModal
          t={t}
          text={voiceText}
          setText={setVoiceText}
          result={voiceResult}
          loading={voiceLoading}
          onRecognize={handleVoice}
          onSave={handleVoiceSave}
          onClose={closeVoice}
        />
      </Modal>
    </SafeAreaView>
  );
}

const ROOM_TEMP = ['bread', 'banana', 'rice', 'pasta', 'oil', 'oat', 'honey', 'quinoa', 'bean', 'lentil', 'garlic', 'butter', 'peanut'];

function isFridgeFood(item) {
  const name = (item?.name || '').toLowerCase();
  return !ROOM_TEMP.some((word) => name.includes(word));
}

function stripLocation(item) {
  const { storageLocation, ...rest } = item;
  return rest;
}

function PantryItemCard({ item, t, onEdit, onDelete }) {
  const daysLeft = Math.ceil((new Date(item.expirationDate) - new Date()) / (1000 * 60 * 60 * 24));
  const status = getExpirationStatus(item.expirationDate);
  const statusColor =
    status === 'urgent' ? colors.danger : status === 'warning' ? colors.warning : colors.sage;

  return (
    <Card style={styles.itemCard}>
      <TouchableOpacity onPress={onEdit} activeOpacity={0.8}>
        <View style={styles.itemRow}>
          <View style={[styles.itemDot, { backgroundColor: statusColor }]} />
          <View style={styles.itemInfo}>
            <Text style={styles.itemName}>{getFoodDisplayName(item.name, t)}</Text>
            <Text style={styles.itemMeta}>
              {item.quantity} {formatUnit(item.unit, t)} · {t('expirationShort')}{' '}
              {formatDate(item.expirationDate)}
            </Text>
          </View>
          <View style={styles.itemActions}>
            <View style={[styles.itemBadge, { backgroundColor: statusColor + '20' }]}>
              <Text style={[styles.itemBadgeText, { color: statusColor }]}>
                {expirationLabel(daysLeft, t)}
              </Text>
            </View>
            <TouchableOpacity onPress={onDelete} style={styles.deleteButton}>
              <Ionicons name="trash-outline" size={18} color={colors.textTertiary} />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </Card>
  );
}

function ItemFormModal({ item, t, onClose, onSave }) {
  const [name, setName] = useState(item ? getFoodDisplayName(item.name, t) : '');
  const [quantity, setQuantity] = useState(item?.quantity?.toString() || '1');
  const [unit, setUnit] = useState(item?.unit || 'g');
  const [expiration, setExpiration] = useState(item?.expirationDate || '');

  const save = () => {
    if (!name.trim()) return;
    onSave({
      name: toStoredFoodName(name),
      quantity: Math.max(0, parseFloat(quantity) || 0),
      unit,
      expirationDate: expiration,
    });
  };

  return (
    <View style={modalStyles.overlay}>
      <View style={modalStyles.container}>
        <View style={modalStyles.header}>
          <Text style={modalStyles.title}>{item ? t('editItem') : t('addItem')}</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <ScrollView showsVerticalScrollIndicator={false}>
          <Text style={modalStyles.label}>{t('foodName')}</Text>
          <TextInput
            style={modalStyles.input}
            value={name}
            onChangeText={setName}
            placeholder={t('foodNameHint')}
            placeholderTextColor={colors.textTertiary}
          />

          <Text style={modalStyles.label}>{t('quantity')}</Text>
          <TextInput
            style={modalStyles.input}
            value={quantity}
            onChangeText={setQuantity}
            keyboardType="decimal-pad"
            placeholder="1"
          />

          <Text style={modalStyles.label}>{t('unit')}</Text>
          <View style={modalStyles.chipRow}>
            {UNITS.map((u) => (
              <TouchableOpacity
                key={u}
                style={[modalStyles.chip, unit === u && modalStyles.chipActive]}
                onPress={() => setUnit(u)}
              >
                <Text style={[modalStyles.chipText, unit === u && modalStyles.chipTextActive]}>
                  {formatUnit(u, t)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={modalStyles.label}>{t('expirationDate')}</Text>
          <TextInput
            style={modalStyles.input}
            value={expiration}
            onChangeText={setExpiration}
            placeholder={t('expirationDateHint')}
          />

          <Button title={t('save')} onPress={save} style={modalStyles.saveButton} />
        </ScrollView>
      </View>
    </View>
  );
}

function VoiceModal({ t, text, setText, result, loading, onRecognize, onSave, onClose }) {
  const [draft, setDraft] = useState(null);
  useEffect(() => {
    if (!result) {
      setDraft(null);
      return;
    }
    setDraft({
      name: getFoodDisplayName(result.name, t),
      quantity: String(result.quantity ?? 1),
      unit: result.unit || 'g',
      expirationDate: result.expirationDate || '',
      intent: result.intent || 'unclear',
      countNutrition: false,
    });
  }, [result, t]);
  return (
    <View style={modalStyles.overlay}>
      <View style={modalStyles.container}>
        <ScrollView showsVerticalScrollIndicator={false}>
        <View style={modalStyles.header}>
          <Text style={modalStyles.title}>{t('voiceInput')}</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <Text style={modalStyles.label}>{t('voiceHint')}</Text>
        <TextInput
          style={[modalStyles.input, { minHeight: 80, textAlignVertical: 'top' }]}
          value={text}
          onChangeText={setText}
          placeholder={t('voicePlaceholder')}
          placeholderTextColor={colors.textTertiary}
          multiline
        />
        <Button
          title={loading ? t('listening') : t('recognize')}
          onPress={onRecognize}
          loading={loading}
          style={modalStyles.recognizeButton}
        />
        {draft && (
          <Card noShadow style={modalStyles.resultCard}>
            <Text style={modalStyles.resultTitle}>{t('recognized')}</Text>
            {draft.intent === 'unclear' && <Text style={modalStyles.resultRow}>{t('intentUnclear')}</Text>}
            <View style={modalStyles.chipRow}>
              {['add', 'consume'].map((intent) => (
                <TouchableOpacity key={intent} style={[modalStyles.chip, draft.intent === intent && modalStyles.chipActive]} onPress={() => setDraft((current) => ({ ...current, intent }))}>
                  <Text style={[modalStyles.chipText, draft.intent === intent && modalStyles.chipTextActive]}>{intent === 'add' ? t('intentAdd') : t('intentUse')}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput style={modalStyles.input} value={draft.name} onChangeText={(name) => setDraft((current) => ({ ...current, name }))} />
            <TextInput style={modalStyles.input} keyboardType="decimal-pad" value={draft.quantity} onChangeText={(quantity) => setDraft((current) => ({ ...current, quantity }))} />
            <View style={modalStyles.chipRow}>
              {UNITS.map((unit) => (
                <TouchableOpacity key={unit} style={[modalStyles.chip, draft.unit === unit && modalStyles.chipActive]} onPress={() => setDraft((current) => ({ ...current, unit }))}>
                  <Text style={[modalStyles.chipText, draft.unit === unit && modalStyles.chipTextActive]}>{formatUnit(unit, t)}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {draft.intent === 'add' && (
              <TextInput style={modalStyles.input} value={draft.expirationDate} onChangeText={(expirationDate) => setDraft((current) => ({ ...current, expirationDate }))} placeholder={t('expirationDateHint')} />
            )}
            {draft.intent === 'consume' && (
              <TouchableOpacity style={modalStyles.chip} onPress={() => setDraft((current) => ({ ...current, countNutrition: !current.countNutrition }))}>
                <Text style={modalStyles.chipText}>{draft.countNutrition ? '✓ ' : ''}{t('countNutrition')}</Text>
              </TouchableOpacity>
            )}
          </Card>
        )}
        {draft && draft.intent !== 'unclear' && (
          <Button
            title={draft.intent === 'consume' ? t('quickConsumeAction') : t('addToPantry')}
            onPress={() => onSave(draft)}
            style={modalStyles.saveButton}
          />
        )}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: borderRadius.round,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    marginLeft: spacing.sm,
    ...typography.body,
    color: colors.textPrimary,
  },
  consumeMic: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  consumeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    width: '100%',
  },
  consumeInput: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.card,
    borderRadius: borderRadius.round,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.border,
    fontSize: 12,
    lineHeight: 16,
    color: colors.textPrimary,
  },
  consumeButton: {
    marginLeft: spacing.xs,
    flexShrink: 0,
    backgroundColor: colors.sage,
    borderRadius: borderRadius.round,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  consumeButtonText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '500',
    color: colors.textInverse,
  },
  undoButton: {
    alignSelf: 'flex-start',
    marginTop: spacing.xs,
    backgroundColor: colors.sage,
    borderRadius: borderRadius.round,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  undoButtonIdle: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  undoButtonText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '500',
    color: colors.textInverse,
  },
  undoButtonTextIdle: {
    color: colors.textSecondary,
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.sage,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.sm,
  },
  list: {
    marginBottom: 76,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  loading: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xl,
  },
  group: {
    marginBottom: spacing.lg,
  },
  groupTitle: {
    ...typography.captionMedium,
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
  itemCard: {
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: spacing.sm,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  itemMeta: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 8,
    marginRight: spacing.sm,
  },
  itemBadgeText: {
    ...typography.captionMedium,
  },
  deleteButton: {
    padding: spacing.xs,
  },
  fabRow: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
  fabMain: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.sage,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.sm,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 5,
  },
  fabSecondary: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
  },
});

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  container: {
    backgroundColor: colors.background,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: Platform.OS === 'ios' ? spacing.xxl : spacing.lg,
    maxHeight: '85%',
    width: '100%',
    maxWidth: 390,
    overflow: 'scroll',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  label: {
    ...typography.captionMedium,
    color: colors.textSecondary,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    ...typography.body,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.round,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: spacing.sm,
    marginBottom: spacing.sm,
  },
  chipActive: {
    backgroundColor: colors.sage,
    borderColor: colors.sage,
  },
  chipText: {
    ...typography.body,
    color: colors.textPrimary,
  },
  chipTextActive: {
    color: colors.textInverse,
  },
  saveButton: {
    marginTop: spacing.lg,
  },
  recognizeButton: {
    marginTop: spacing.md,
  },
  resultCard: {
    padding: spacing.md,
    marginTop: spacing.md,
    backgroundColor: colors.backgroundWarm,
  },
  resultTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  resultRow: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 2,
  },
});
