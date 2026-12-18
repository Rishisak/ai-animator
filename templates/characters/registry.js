// Modular Character Registry wrapping V1 window.RIG without altering rig.js API.
(() => {
  const registry = {
    leo: (ctx, x, y, opts = {}) => window.RIG.drawCharacter(ctx, x, y, { ...opts, who: 'leo' }),
    toby: (ctx, x, y, opts = {}) => window.RIG.drawCharacter(ctx, x, y, { ...opts, who: 'toby' }),
  };
  window.CHAR_REGISTRY = {
    register(name, fn) { registry[String(name).toLowerCase()] = fn; },
    draw(ctx, who, x, y, opts = {}) {
      const key = String(who || 'leo').toLowerCase();
      const fn = registry[key] || registry.leo;
      return fn(ctx, x, y, opts);
    },
    list() { return Object.keys(registry); },
  };
})();
