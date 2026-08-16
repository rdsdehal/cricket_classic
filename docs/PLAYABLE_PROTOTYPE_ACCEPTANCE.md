# Playable Prototype Acceptance

The prototype is not ready until every item below is true in the running browser.

## Broadcast presentation

- Camera is behind and slightly above the bowler, facing the striker.
- Bowler and umpire read from behind in the near field; batter and keeper read from the front at the far end.
- Pitch, players, stumps, ball, and shadows occupy coherent simulated 3D space projected into a pixel-art camera with perspective and depth.
- The presentation is original pseudo-3D retro pixel sports—not copied sprites or a flat board-game view.

## Delivery and batting

- Ball is released from a bowler animation and moves in a 3D trajectory.
- Gravity, bounce, pace retention, line, and length visibly affect where it reaches the striker.
- Keyboard actions visibly animate footwork and bat path.
- Contact is determined by bat geometry plus input time, not a fixed position-score window.
- Early, perfect, and late contact have recognisably different direction, power, edge, and dismissal risk.
- Player can deliberately leave, defend, drive, cut/pull, and loft in a short practice over.

## Verification

- Unit tests cover deterministic simulation and timing/contact outcomes.
- Scene is manually played in browser with each supported control.
- Visual screenshot/review confirms camera and player orientation.
