// The storage of the site itself. It can be full, blocked, or changed by the site: the review then
// works without what it remembers.

export function readStored<Value>(key: string, isValid: (value: unknown) => value is Value) {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    return isValid(value) ? value : null;
  } catch {
    return null;
  }
}

export function writeStored(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn('Difflight could not remember this', error);
  }
}
