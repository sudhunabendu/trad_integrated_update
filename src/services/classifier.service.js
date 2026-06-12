export function classifyProduct({ htn = '', description = '' }) {
  const d = `${htn} ${description}`.toLowerCase();
  const categories = new Set();
  if (htn.startsWith('9503') || /toy|blocks|doll|scooter/.test(d)) categories.add('toy');
  if (htn.startsWith('8504') || /adapter|charger|electrical|power/.test(d)) categories.add('electronics');
  if (/food|snack|candy|fish|meat/.test(d)) categories.add('food');
  if (/drug|medicine|pharma|tablet|capsule/.test(d)) categories.add('drug');
  if (/apparel|shirt|garment|cotton/.test(d)) categories.add('apparel');
  if (/chemical|solvent|paint/.test(d)) categories.add('chemical');
  return categories.size ? [...categories] : ['unknown'];
}
