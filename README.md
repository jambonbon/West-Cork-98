# West Cork ’98

Version 10 • Two versions joined, with Whiddy Island, Last Orders and loose scenery

Extract the entire folder and open index.html in a modern desktop browser. WebGL gives the best performance and adds atmospheric lighting and shadows. A basic software renderer starts automatically if the browser lacks a WebGL context. The game runs locally with no build step or external assets. On an iPhone or Android phone, open it from a web link, since phones cannot run it from inside a zip.

## Play

Select Bantry House for the garden walk. Follow the gold drive to the forecourt, brake, exit with F and walk around the west side of the house to the fountain. The Hundred Steps climb south to the woodland lookout. Turn around at the top to see Bantry Bay. Use M and select pins 10 or 11 for a quick visit. R returns you to the GT on this tour.

The taxi, tour minibus, surf wagon and grounds tractor are available at the visitor car park. Watch for moving traffic along the N71.

Coast Drive starts in the GT on The Quay at the edge of Wolfe Tone Square. Follow the gold route for about 1.94 km, passing the Bantry House gates and Abbey Beach junction, then turn left into the Westlodge Hotel drive. The route has no time limit. Press V for the view from the driver’s seat. Choose Rain in the pause menu for a wet drive. The Time button there switches between Day, Evening and Night.

Press M and choose Coast for an overview. Pins 7–9 let you visit on foot or start a new Coast Drive nearby in the GT. In Coast Drive, R returns a pedestrian to the GT or puts the GT back on the nearest part of the route.

Bay Run starts in the Rally GT. Accelerate to start the clock and pass the 13 gold gates in sequence. Pause to restart in a tractor or van. Each vehicle type keeps a separate best time in this browser when local storage is available. Race traffic is disabled. The weather is fixed when a run starts, and wet and dry runs keep separate best times. A pale ghost car replays your quickest recorded run, each gate shows the gap to it, and there are gold, silver and bronze target times for every vehicle.

Choose Wolfe Tone Square for a Friday morning in Free Roam. Walk to the statue, market stalls and bus shelter in any order. The map marks each stop you visit. You can also press F at the start to drive your red GT. Choose New Street to start outside the Anchor Tavern as before. Walk up to a parked vehicle to see the action prompt. Taking someone else's vehicle starts a Garda pursuit. Gain at least 11 metres of separation for the pursuit timer to count down. A stopped car within reach of the patrol can be caught.

The blue Civic (93-C-2841) and the maroon Escort (95-C-6317) are on the far side of the red GT. Both are available in Free Roam. Their plates are fictional. The red GT shares the Civic body.

Press C to hide or restore the display for screenshots. Use WASD or the arrow keys to move. Hold S to brake and reverse. Space operates the handbrake. Shift sprints on foot, with a billionaire strut. Turn in and tap Space to start a slide, then steer out of it. Cars lean, lose grip on grass and in the rain, slow down on hills, and shove other cars that they hit. Pedestrians go flying, cartoon style, and the Garda come after you. F enters or exits at low speed. V cycles views. Drag to look around. H sounds the horn and P toggles the wipers. B steps through the tunes on Bay FM and then turns the radio off. M toggles the live street map and N toggles the corner minimap. Escape pauses. R returns you to the last gate with a three-second penalty or resets your position in Free Roam.

## On a phone

Hold the arrows to steer and drive. Hand brake becomes Run when you are on foot; tap it once to keep running. Enter changes to Exit in a vehicle and to Reset in Bay Run. Drag the scene to look around. Add the page to your Home Screen to play without the browser bars.

## Finding your way

Drag the map to pan. Zoom in to read more street names. Follow recentres the view on you. Town shows the wider area. The game continues while the map is open.

The eleven map landmarks are marked as found when you reach them. Finds, sound, weather and radio settings are saved in this browser.

In Free Roam, select any of the three square landmarks, the Anchor Tavern, Ma Murphy’s or Julie’s Diner to see its direction and distance. Choose Visit on foot to go straight to the street outside when you are clear of pursuit.

## Edit

- boot.js loads the other files and drives the loading bar.
- index.html and style.css define menus, touch controls and the heads-up display.
- bantry.js contains the geographic data used by the game and both maps. See SOURCES.txt for credits and licence details.
- map.js draws the map and handles landmark selection and navigation.
- square.js builds the market, shelter and memorial. The later statue is a deliberate addition to our 1998 setting.
- estate.js builds the drive, parterre, fountain, steps and garden tour.
- coast.js adds the estate, seafront, Abbey and hotel, plus road shading and route measurements.
- world.js builds scenery, lighting, roads and obstacles. One unit represents one metre. X increases east and Z increases south.
- daylight.js generates the panorama and stone paving.
- detail.js builds the figures, market furniture, instruments and car finishes.
- garage.js contains the model data exported from the project’s Blender cars in a format that works offline.
- cars.js builds vehicles, driver controls and pedestrians.
- game.js handles movement, cameras, audio, weather, the checkpoint course and pursuits.
- physics.js holds the handling, collisions and suspension. The handling table at the top sets grip, weight and lean for each vehicle.
- fx.js holds the time of day, lamps, headlights, tyre marks and smoke.
- outer.js, organico.js, town9.js, midnight.js, social.js, after.js, orders.js and whiddy.html/whiddy.js come from Liam's V9.3: the Airfield Drive and south roads, Organico, town shopfronts and the Garda station, neon after dark, Julie's, the Anchor, pool and ATMs, Night Sprint, After Hours, Last Orders, and penalties on Whiddy Island.
- island.js opens Whiddy Island over the game.
- props.js topples trees, lamps, signs, benches, market stalls, flower tubs and sheep when a car hits them. Buildings, stone walls, hedges and the statues stay solid. Wrap scenery in prop() and endProp() in world.js to make it loose.
- people.js makes pedestrians tumble, get up and walk on when a car hits them, and runs the very large Garda on foot.
- sound.js synthesises Bay FM, the engine note, rain, sea, gulls and footsteps. The three radio tunes were written for the game.
- progress.js saves settings and landmarks, and runs the ghost and medals. Edit medalTimes to change the targets.
- soft.js draws the scene on a 2D canvas when WebGL is unavailable.

The game uses original stylised models and a modern map of Bantry interpreted for 1998. Road widths, elevations, shopfronts and the placement of historical entrances are approximate. Some roads end at the playable boundary. Landmarks are exteriors only. The N71, coastline and elevation use current map data. The drives, landscaping, architecture and period details are interpretations. Other shops and vehicle names are fictional. Mirrors do not reflect the scene. The title painting is original generated artwork.

The included Three.js r160 library is distributed under the MIT license in LICENSE.txt. Anton and Barlow Condensed are distributed under their respective Open Font Licenses.

## Version 10: both versions together

Version 10 joins version 9.0 (phone play, sound, physics, loose scenery) with Liam's V9.3. Where they overlapped:

- Night uses one sky and one set of street lamps. Liam's neon, lamplight and wet reflections sit on top. Press L for day or night.
- G switches high beams, because B is the radio.
- Running uses stamina more slowly than in V9.3, and you catch your breath by walking.
- If the Gardaí catch you in town, you pay 5 and walk out of the station with your car outside.
