function parseClickBatch(entries, fallbackTime = new Date().toISOString()) {
  const result = {
    shortCodes: [], days: [], counts: [],
    visitorCodes: [], visitorIds: [], firstSeen: [], lastSeen: [],
  };
  for (let i = 0; i < entries.length; i += 2) {
    const field = entries[i];
    const value = entries[i + 1];
    if (field.startsWith("v|")) {
      const [, code, visitor] = field.split("|");
      const times = /^\d{4}-\d\d-\d\dT.*\|\d{4}-\d\d-\d\dT/.test(value)
        ? value.split("|") : [fallbackTime, fallbackTime];
      result.visitorCodes.push(code);
      result.visitorIds.push(visitor);
      result.firstSeen.push(times[0]);
      result.lastSeen.push(times[1]);
    } else {
      const match = /^(\d{4}-\d{2}-\d{2})\|(.+)$/.exec(field);
      result.days.push(match ? match[1] : fallbackTime.slice(0, 10));
      result.shortCodes.push(match ? match[2] : field);
      result.counts.push(Number(value));
    }
  }
  return result;
}

module.exports = { parseClickBatch };
