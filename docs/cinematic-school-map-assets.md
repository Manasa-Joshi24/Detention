# Cinematic School Map artwork and audio

- `frontend/public/images/map/oakridge-hall.png` is the clean hallway plate generated with the built-in ImageGen tool. The game displays it behind the interactive map.
- `frontend/public/images/map/school-map-reference.png` is the supplied reference. The five portals use tightly clipped artwork areas from the reference. Their frames, labels, paths, seals, and controls are rendered separately as React, CSS, and SVG.
- `frontend/public/images/intro-05.png` is the existing hallway fallback if the map plate fails to load.
- The map soundtrack, wind, hallway creaks, and interaction cues are synthesized through the existing Web Audio service. There are no required external audio files.

## Hallway generation prompt

> Use case stylized-concept. Create one wide 16:9 cinematic full bleed video game environment painting, for the backdrop only of the supplied Eastervale Academy map UI. Reference is composition, lighting and rendering style. EMPTY gothic haunted school interior corridor, straight central vanishing point with old floor tiles reflecting purple moonlight. Tall pointed stone framed windows line the LEFT side with a big bright cold full moon and bare tree branches. Far right rows of aged school lockers and antique wood wainscoting. Candles and stacked books very low in both foreground corners. Thin lilac floor fog, shiny slate floors, subtle floating specks. Moody stylized semi-realistic anime game background like the reference; warm candlelight near lower corners and vivid indigo moonlight, strong but readable material detail. Frame the corridor at eye level. No characters, no displayed typography, no icons, no HUD, no interface, no cards, no game paths, no crests or text anywhere. Existing reference is only design guidance, output is clean art only. Give generous uncluttered center space for foreground interactive overlay. Wide landscape.
