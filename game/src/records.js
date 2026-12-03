const recordKey = (trackIndex) => `ember-grand-prix-lap-${trackIndex}`;

export function loadLapRecord(trackIndex) {
  try {
    const value = JSON.parse(localStorage.getItem(recordKey(trackIndex)) ?? 'null');
    if (!value || !Number.isFinite(value.seconds) || !Array.isArray(value.samples)) return null;
    return value;
  } catch {
    return null;
  }
}

export function saveLapRecord(trackIndex, seconds, samples) {
  const previous = loadLapRecord(trackIndex);
  if (previous && previous.seconds <= seconds) return previous;
  const record = { seconds, samples: samples.map((distance) => Math.round(distance * 100) / 100) };
  try {
    localStorage.setItem(recordKey(trackIndex), JSON.stringify(record));
  } catch {
    return record;
  }
  return record;
}
