/*
 * Animation layer (visual only): it never changes the game grid, score or clock.
 * A matched pair is made unavailable by the logic layer immediately; this layer
 * only plays the visual effect and hides the finished tiles when the effect ends.
 */
(function () {
  let pending = 0;
  let callbacks = [];
  let timers = new Set();

  function finishOne() {
    pending = Math.max(0, pending - 1);
    if (pending === 0) {
      const ready = callbacks;
      callbacks = [];
      ready.forEach((callback) => {
        try { callback(); } catch (error) { console.error(error); }
      });
    }
  }

  function clearPair(nodes, onAllFinished) {
    const validNodes = (nodes || []).filter(Boolean);
    if (!validNodes.length) {
      if (typeof onAllFinished === 'function') {
        if (pending === 0) onAllFinished();
        else callbacks.push(onAllFinished);
      }
      return;
    }
    if (typeof onAllFinished === 'function') callbacks.push(onAllFinished);

    pending += 1;
    validNodes.forEach((node) => {
      node.classList.remove('selected');
      node.classList.add('clearing');
    });

    const timerId = setTimeout(() => {
      timers.delete(timerId);
      validNodes.forEach((node) => {
        node.classList.remove('clearing', 'selected');
        node.classList.add('gone');
        node.setAttribute('aria-hidden', 'true');
      });
      finishOne();
    }, 320);
    timers.add(timerId);
  }

  function wrong(nodes) {
    (nodes || []).forEach((node) => {
      if (!node) return;
      node.classList.remove('wrong');
      void node.offsetWidth;
      node.classList.add('wrong');
    });
  }

  function isIdle() {
    return pending === 0;
  }

  function reset() {
    timers.forEach((timerId) => clearTimeout(timerId));
    timers.clear();
    pending = 0;
    callbacks = [];
  }

  window.GameAnimation = { clearPair, wrong, isIdle, reset };
})();
