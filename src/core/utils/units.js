export function formatUnit(unit, t = (key) => key) {
  if (!unit) return '';
  const translated = t(`unit_${unit}`);
  return translated === `unit_${unit}` ? unit : translated;
}
