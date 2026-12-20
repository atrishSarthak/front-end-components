import { Quaternion, Vector3 } from "three";

const STEP = 1 / 240;
const error = new Quaternion();
const axis = new Vector3();
const spin = new Quaternion();

export class ScalarSpring {
  velocity = 0;
  target: number;
  constructor(public value: number, public stiffness = 9, public damping = 1, private readonly tolerance = 2e-4) {
    this.target = value;
  }
  step(dt = STEP) {
    const w = this.stiffness;
    this.velocity += (w * w * (this.target - this.value) - 2 * this.damping * w * this.velocity) * dt;
    this.value += this.velocity * dt;
  }
  snap() {
    this.value = this.target;
    this.velocity = 0;
  }
  get resting() {
    return Math.abs(this.target - this.value) < this.tolerance && Math.abs(this.velocity) < this.tolerance * 10;
  }
}

/** A rigid body pulled towards a pose. Retargeting mid-flight keeps its momentum. */
export class PoseSpring {
  readonly position = new Vector3();
  readonly velocity = new Vector3();
  readonly rotation = new Quaternion();
  readonly angular = new Vector3();
  readonly targetPosition = new Vector3();
  readonly targetRotation = new Quaternion();
  constructor(public stiffness = 8, public damping = 1) {}

  step(dt = STEP) {
    const w = this.stiffness;
    const pull = w * w * dt;
    const drag = 2 * this.damping * w * dt;
    this.velocity.x += (this.targetPosition.x - this.position.x) * pull - this.velocity.x * drag;
    this.velocity.y += (this.targetPosition.y - this.position.y) * pull - this.velocity.y * drag;
    this.velocity.z += (this.targetPosition.z - this.position.z) * pull - this.velocity.z * drag;
    this.position.addScaledVector(this.velocity, dt);

    error.copy(this.rotation).invert().premultiply(this.targetRotation);
    if (error.w < 0) error.set(-error.x, -error.y, -error.z, -error.w);
    const sine = Math.hypot(error.x, error.y, error.z);
    const angle = 2 * Math.atan2(sine, error.w);
    axis.set(error.x, error.y, error.z).multiplyScalar(sine > 1e-9 ? angle / sine : 2);
    this.angular.addScaledVector(axis, pull).multiplyScalar(Math.max(0, 1 - drag));
    const turn = this.angular.length() * dt;
    if (turn > 1e-9) {
      spin.setFromAxisAngle(axis.copy(this.angular).normalize(), turn);
      this.rotation.premultiply(spin).normalize();
    }
  }
  snap() {
    this.position.copy(this.targetPosition);
    this.rotation.copy(this.targetRotation);
    this.velocity.set(0, 0, 0);
    this.angular.set(0, 0, 0);
  }
  get resting() {
    return (
      this.position.distanceToSquared(this.targetPosition) < 1e-5 &&
      this.velocity.lengthSq() < 1e-3 &&
      this.rotation.angleTo(this.targetRotation) < 5e-4 &&
      this.angular.lengthSq() < 2e-5
    );
  }
}

export { STEP };
