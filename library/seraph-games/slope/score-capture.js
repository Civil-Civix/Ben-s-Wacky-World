(function () {
  "use strict";
  // Unity 2017 stores PlayerPrefs as a UnityPrf binary file in IndexedDB.
  // Only report an observed increase in this game's HighScoreSlope preference.
  const store = window.IDBObjectStore && IDBObjectStore.prototype;
  if (!store || window.parent === window) return;
  const put = store.put;
  let baseline = null;
  let played = false;
  window.addEventListener("pointerdown", () => { played = true; }, true);
  window.addEventListener("keydown", () => { played = true; }, true);
  function readHighScore(bytes) {
    if (bytes.length < 15 || String.fromCharCode(...bytes.slice(0, 8)) !== "UnityPrf") return null;
    // Match the length-prefixed key and Unity's int32 type marker. Other
    // preferences may use platform-specific types, so skip their payloads.
    const key = "HighScoreSlope";
    for (let i = 15; i + key.length + 6 <= bytes.length; i++) {
      if (bytes[i] !== key.length) continue;
      let matches = true;
      for (let j = 0; j < key.length; j++) {
        if (bytes[i + 1 + j] !== key.charCodeAt(j)) { matches = false; break; }
      }
      const type = i + 1 + key.length;
      if (matches && bytes[type] === 254) {
        return new DataView(bytes.buffer, bytes.byteOffset + type + 1, 4).getInt32(0, true);
      }
    }
    return 0;
  }
  store.put = function (value, key) {
    try {
      if (typeof key === "string" && /^\/idbfs\/[a-f0-9]+\/PlayerPrefs$/.test(key) && value && value.contents) {
        const bytes = value.contents instanceof Uint8Array ? value.contents : new Uint8Array(value.contents);
        const score = readHighScore(bytes);
        if (score !== null && Number.isSafeInteger(score) && score >= 0) {
          if (baseline !== null && played && score > baseline) {
            window.parent.postMessage({type:"bww:arcade-score", game:"slope", score}, location.origin);
          }
          baseline = score;
        }
      }
    } catch (_) { /* Leave Unity's storage operation untouched. */ }
    return put.apply(this, arguments);
  };
})();
