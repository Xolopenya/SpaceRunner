import type { Page } from '@playwright/test';

/** Bounded acceleration of the same 120 Hz flight. Collision and admission remain active. */
export function advanceSector(page: Page, until: number) {
  return page.evaluate(limit => {
    const game = window.spaceRunner as any;
    const model = game.model;
    const input = () => {
      const witness = model.field.certificate;
      let tick = witness ? Math.round((model.elapsed - witness.context.elapsed) * 120) : 0;
      for (const control of witness?.controls ?? []) {
        if (tick < control.ticks) return control.input;
        tick -= control.ticks;
      }
      return { x: 0, y: 0 };
    };
    game.loop.stop();
    while (model.elapsed < limit && model.state === 'PLAYING' && !model.field.fault) {
      model.beginPlanningFrame();
      for (let tick = 0; tick < 2 && model.elapsed < limit; tick++) {
        model.step(1 / 120, input());
        model.events.flush();
        game.feedback.flush();
      }
      model.finishPlanningFrame(1 / 60);
      game.audio.pressure.update(model.distance, model.field);
    }
    game.loop.render(0);
    return { state: model.state, elapsed: model.elapsed, sector: model.sector, distance: model.distance,
      hull: model.hull, fault: model.field.fault, pressure: game.audio.pressure.current };
  }, until);
}
