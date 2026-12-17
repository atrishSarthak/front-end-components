import { SnowFall } from './snowfall.js'

new SnowFall({
  density: 0.2,   // more / fewer flakes
  speed: 0.6,     // fall speed
  wind: 0.3,    // base wind direction
  size: 1.2,      // flake size
  pointerStrength: 0.3, // mouse push: 0 = none, 1 = strong
  backZ: 0,     // far flakes: behind content
  frontZ: 1.5,    // near flakes: in front of content
})