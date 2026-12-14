# Kashyap Tanuku | Portfolio

A static GitHub Pages portfolio with a real-time deep-space backdrop. Serve the repository over HTTP for ES modules. No build or package install is required.

```sh
python3 -m http.server 8026 --bind 127.0.0.1
```

Open [the preview](http://127.0.0.1:8026/). The existing CNAME, résumé, links, and independent Xpdite subsite are retained. The 404 page still redirects case variants of Xpdite paths.

## Interaction

- Scroll to fly around the black hole and visit every stop. Click the rocket to advance one stop. The top navigation highlights the current section in white. The bottom left holds GitHub, LinkedIn, and the résumé. Use the bottom right button to pause or resume motion.
- Choose a luminous point or label to explore the magnetar’s jobs, the six projects in the [Butterfly Nebula (NGC 6302)](https://science.nasa.gov/image-detail/383775main_ngc-6302_226/), or the bio and toolkit in the supernova. The details view includes an interactive 3D model. Use the arrows for adjacent entries. On Contact, the rocket disappears into the galaxy. Select the galaxy or Get in touch to open the form.
- Hover over a technology icon, focus it with the keyboard, or tap it to see its name. Tap again to clear the selection.
- Drag a scene or use the arrow keys when focused to rotate. Home resets orientation. Click or press Enter to expand the viewer. Use the wheel or zoom buttons for magnification and Escape to exit.
- Motion respects the system preference and can be paused for the session. The site has no audio.

## Implementation

- `index.html` contains the portfolio content, accessible controls, and contact form. All projects remain readable without scripting.
- `style.css` handles responsive layouts. Manrope and IBM Plex Mono are served locally with their licenses in `fonts/`.
- `script.js` synchronizes chapter positions, the camera, optional Lenis scrolling, motion preferences, and EmailJS.
- `journey.js` manages object interaction, the project viewer, detail dialogs, and the accessible labels for `icons/technology.svg`. When adding a technology to a list, add its symbol to the sprite using the lowercase, hyphenated name or set an alias in `journey.js`.
- `flight.js` projects the same moving landmarks for the star positions, HTML labels, and rocket trajectory. `passages.js` renders the wormhole, magnetic pulse, burst, and galaxy crossing.
- `orbital.js` runs one WebGL 2 context. It caches distant stars and nebular dust in a framebuffer on resize. Nearby stars use a single draw call. The rocket follows a reversible path based on measured section positions.
- `studio.js` defines lighting and common Three.js modeling primitives. `vehicle.js` revolves the center path of the Xpdite logo into a 3D hull and adds a moving layer of dust. `systems.js` and `spectra.js` assemble the scenes and their moving landmarks from luminous particles. `projects.js` contains the six animated project models.
- `shaders.js` draws the accretion disk, magnetic field, supernova debris, and spiral galaxy. These are artistic simulations. The disk uses Keplerian angular speed and approximate light bending. NASA’s [accretion disk visualization](https://science.nasa.gov/svs/black-hole-accretion-disk-visualization/), [magnetar illustration](https://science.nasa.gov/asset/hubble/illustration-of-magnetar/), and [Cassiopeia A model](https://science.nasa.gov/3d-resources/cassiopeia-a-supernova-b-2023/) informed the designs.
- The flight scenes share one GPU particle buffer. Shader compilation starts in idle time after the first render. Each passage reduces particle counts as the outgoing object recedes, then restores full detail on approach. Rendering is resolution-capped and scales down under sustained load. Ambient drawing stops when paused or hidden. The WebP stills in `images/` provide fallbacks for unsupported graphics, context loss, and script-free viewing.

## Contact

The existing EmailJS service, public browser key, and template are unchanged. Delivery depends on the service and its allowed domains. Failure preserves the message and visitors can also use the direct email link. Intercept the EmailJS endpoint in automated tests to avoid sending real email.
