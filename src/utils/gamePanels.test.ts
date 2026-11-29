import test from "node:test";
import assert from "node:assert/strict";
import {
  togglePanel,
  panelKey,
  type Panel,
} from "../multiplayer/GamePanels.tsx";
test("one panel replaces the previous panel, and toggling it or Escape closes it", () => {
  let active: Panel = null;
  for (const next of ["menu", "room", "help", "rules", "settings"] as const) {
    active = togglePanel(active, next);
    assert.equal(active, next);
  }
  active = togglePanel(active, "settings");
  assert.equal(active, null);
  assert.equal(panelKey("Escape", true), null);
  assert.equal(panelKey("KeyM", false), "menu");
  assert.equal(panelKey("KeyH", false), "help");
  for (const key of ["KeyM", "KeyH"]) {
    assert.equal(panelKey(key, true), undefined);
    assert.equal(panelKey(key, false, true), undefined);
    assert.equal(panelKey(key, false, false, true), undefined);
  }
});
