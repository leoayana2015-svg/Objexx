import * as THREE from 'three';
import { SUPERVAN_EYE_HEIGHT } from './van-doors.js';

const up = new THREE.Vector3(0, 1, 0);

// One view spans all the panes. Interpolate clip coordinates and divide by W
// in the fragment shader so the glass doesn't stretch or repeat a street.
function windowMaterial(target) {
  return new THREE.ShaderMaterial({
    defines: target.isWebGLCubeRenderTarget ? { PARKED_VIEW: 1 } : {},
    uniforms: { street: { value: target.texture }, heading: { value: 0 } },
    vertexShader: `
      varying vec3 view;
      varying vec2 pane;
      void main() {
        pane = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        #ifdef PARKED_VIEW
          view = (modelMatrix * vec4(position, 1.)).xyz - cameraPosition;
        #else
          view = gl_Position.xyw;
        #endif
      }`,
    fragmentShader: `
      #ifdef PARKED_VIEW
        uniform samplerCube street;
        uniform float heading;
      #else
        uniform sampler2D street;
      #endif
      varying vec3 view;
      varying vec2 pane;
      void main() {
        #ifdef PARKED_VIEW
          float s = sin(heading), c = cos(heading);
          vec3 outside = textureCube(street, vec3(c*view.x+s*view.z, view.y, c*view.z-s*view.x)).rgb;
        #else
          vec3 outside = texture2D(street, .5 + .5*view.xy/view.z).rgb;
        #endif
        float u = pane.x - .35*pane.y;
        float shine = step(.12,u)-step(.16,u)+step(.18,u)-step(.19,u);
        vec3 glass = mix(outside, vec3(1.,.88,.47), .08+.16*shine);
        gl_FragColor = vec4(glass,1.);
        #include <colorspace_fragment>
      }`,
  });
}

// The pink vans are local. Their stationary view only needs one panorama.
export function createParkedGlass() {
  const target = new THREE.WebGLCubeRenderTarget(384);
  const probe = new THREE.CubeCamera(.2, 1200, target);
  const material = windowMaterial(target);
  function capture(renderer, scene, player, vehicle, van) {
    const p = van.root?.position ?? van;
    const heading = van.heading ?? van.rotation;
    material.uniforms.heading.value = heading + Math.PI;
    probe.position.set(p.x, 2.25, p.z);
    const showPlayer = player.visible, showVehicle = vehicle.visible;
    player.visible = vehicle.visible = false;
    try {
      probe.update(renderer, scene);
    } finally {
      player.visible = showPlayer;
      vehicle.visible = showVehicle;
    }
  }
  return { material, capture };
}

export function createLiveGlass() {
  const target = new THREE.WebGLRenderTarget(1, 1);
  const street = new THREE.PerspectiveCamera(76, 1, .2, 1700);
  const size = new THREE.Vector2();

  function render(renderer, scene, passenger, van) {
    // The cabin faces -Z, the model +Z. Scale walking parallax to keep the
    // eye inside the smaller exterior even at the very back of the cabin.
    street.quaternion.setFromAxisAngle(up, van.heading + Math.PI);
    // Cabin +Z runs towards the rear, so a chassis roll has the opposite
    // sign in the passenger's frame. Keep the outside eye above the road.
    if (van.roll) street.rotateZ(-van.roll);
    street.position.set(.34 * passenger.position.x, .7 * (passenger.position.y - SUPERVAN_EYE_HEIGHT),
      .4 * passenger.position.z).applyQuaternion(street.quaternion);
    street.position.x += van.x;
    street.position.z += van.z;
    street.position.y = Math.max(.32, 2.25 + street.position.y);
    street.quaternion.multiply(passenger.quaternion);
    street.aspect = passenger.aspect;
    street.fov = passenger.fov;
    street.zoom = passenger.zoom;
    street.updateProjectionMatrix();

    // The city needs one reduced-resolution pass, with no extra shadow map.
    renderer.getDrawingBufferSize(size);
    const scale = Math.min(.75, 1280 / size.x, 900 / size.y);
    target.setSize(Math.max(1, Math.round(size.x * scale)), Math.max(1, Math.round(size.y * scale)));
    const previous = renderer.getRenderTarget();
    const shadows = renderer.shadowMap.enabled;
    try {
      renderer.shadowMap.enabled = false;
      renderer.setRenderTarget(target);
      renderer.render(scene, street);
    } finally {
      renderer.setRenderTarget(previous);
      renderer.shadowMap.enabled = shadows;
    }
  }
  return { material: windowMaterial(target), render };
}
