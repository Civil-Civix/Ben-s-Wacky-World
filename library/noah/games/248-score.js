/* Score bridge for the pinned Construct 2 export used by 248.html. */
(() => {
  'use strict';
  const completionActionId = '698981400654066';
  let submitted = false;
  let attempts = 0;
  const install = () => {
    const runtime = window.cr_getC2Runtime?.();
    const action = runtime?.ei?.[completionActionId];
    const globals = runtime?.q1;
    if (!action || typeof action.lc !== 'function' || !Array.isArray(globals)) return false;
    const killTime = globals.find(variable => variable.name === 'KillTime');
    const gameTime = globals.find(variable => variable.name === 'GameTime');
    const characterState = globals.find(variable => variable.name === 'CharacterState');
    if (!killTime || !gameTime || !characterState || typeof gameTime.Ig !== 'function') return false;

    // GameTime is reset by the game's New Game flow. Ordinary deaths keep the run.
    const setGameTime = gameTime.Ig;
    gameTime.Ig = function (value) {
      const result = setGameTime.apply(this, arguments);
      if (value === 0) submitted = false;
      return result;
    };
    // This action runs at the final boss defeat, after the game captures KillTime.
    // Reaching the pineapple / towerfall midpoint is deliberately not completion.
    const complete = action.lc;
    action.lc = function () {
      const result = complete.apply(this, arguments);
      const seconds = killTime.data;
      if (!submitted && characterState.data === 'Gameover' &&
          Number.isFinite(seconds) && seconds > 0 &&
          Number.isSafeInteger(Math.round(seconds * 1000))) {
        submitted = true;
        parent.postMessage({
          type: 'bww:arcade-score',
          game: 'bigtowertinysquare2',
          score: Math.round(seconds * 1000)
        }, '*');
      }
      return result;
    };
    return true;
  };
  // The export downloads its project model asynchronously. Fail closed if it changes.
  const waiting = setInterval(() => {
    if (install() || ++attempts >= 2400) clearInterval(waiting);
  }, 50);
})();