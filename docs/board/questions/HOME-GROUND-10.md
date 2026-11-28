# HOME-GROUND-10 implementation decisions

- A lifted braced panel must keep its timber when it returns to the panel stack. The options are a saved count of braced panels in the stack or refunding timber and requiring another upgrade. Pick: save `bracedPanels` and place these panels first. This keeps the existing free move and survives leaving.
- One crew already does one job at a time. Pick: one nullable `bracing` record, with its target, delivery and stage, using the existing crew clock. A tower reserves six bundles when F accepts the offer; the stopped flatbed collects them at the shed and delivers them beside the tower. No new job starts while bracing is pending.
- Three buggy rams must be separate impacts. Pick: after a held ram, the buggy backs away and makes another run. Continuous contact counts once. Partial panel damage stays with the panel until a repair or lift.
