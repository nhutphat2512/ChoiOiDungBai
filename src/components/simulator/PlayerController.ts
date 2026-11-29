import {
  ConceptPlayerRig,
  type ConceptAppearance,
} from "./ConceptPlayerRig.ts";
import * as THREE from "three";
import {
  CALF_LEN,
  FOOT_SOLE_OFFSET,
  HumanoidAction,
  HumanoidRig,
  computeGaitLegPose,
  computeLowestFootY,
  solveStandingPelvisY,
} from "./HumanoidRig.ts";

export type PlayerAction = HumanoidAction;

export interface PlayerInput {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  jump: boolean;
  interact: boolean;
  sit: boolean;
  wave: boolean;
}

const _moveDir = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _nextPos = new THREE.Vector3();

export class PlayerController {
  public rig: HumanoidRig;
  public group: THREE.Group;
  public position: THREE.Vector3;
  public velocity: THREE.Vector3 = new THREE.Vector3();
  public isSitting: boolean = false;
  public isFirstPerson: boolean = false;
  public currentAction: PlayerAction = "idle";
  public currentSpeedKmh: number = 0;
  public isGrounded: boolean = true;
  public currentGroundY: number = 0;

  private animTime: number = 0;
  private yaw: number = Math.PI; // Face toward stage (-Z) at spawn
  private targetYaw: number = Math.PI;
  private celebrateTimer: number = 0;
  private waveTimer: number = 0;
  private photoTimer: number = 0;
  private savedStandingPos: THREE.Vector3 = new THREE.Vector3(0, 0, 3.8);

  private walkSpeed: number = 3.6;
  private sprintSpeed: number = 8.4;

  constructor(
    gender: "male" | "female" = "male",
    appearance: ConceptAppearance = {},
  ) {
    this.rig = new ConceptPlayerRig(gender, appearance);
    this.group = this.rig.group;
    this.position = this.group.position;
    this.group.rotation.y = this.yaw;
    this.rig.applyPose("idle", 0, true);
  }

  public setFirstPersonMode(enabled: boolean, cameraYaw?: number) {
    this.isFirstPerson = enabled;
    // Hide only the local portrait in first person, including while seated.
    // Third person must restore the complete model.
    this.rig.setFirstPersonVisibility(enabled);
    if (enabled && cameraYaw !== undefined) {
      this.yaw = cameraYaw;
      this.targetYaw = cameraYaw;
      this.group.rotation.y = cameraYaw;
    }
  }

  public triggerCelebration(durationSec: number = 3.5) {
    this.celebrateTimer = durationSec;
    this.isSitting = false;
  }

  public triggerCelebrate(durationSec: number = 3.5) {
    this.triggerCelebration(durationSec);
  }

  public triggerWave(durationSec: number = 2.0) {
    this.waveTimer = durationSec;
  }

  public triggerTakePhoto(durationSec: number = 2.0) {
    this.photoTimer = 0;
    this.waveTimer = durationSec;
    this.currentAction = "wave";
    this.rig.applyPose("wave", 0.25, this.isGrounded);
  }

  public resetPosition(spawnPos?: THREE.Vector3, yaw = Math.PI) {
    const sx = spawnPos ? spawnPos.x : 0;
    const sy = spawnPos ? spawnPos.y : 0;
    const sz = spawnPos ? spawnPos.z : 3.8;
    this.position.set(sx, sy, sz);
    this.savedStandingPos.set(sx, sy, sz);
    this.velocity.set(0, 0, 0);
    this.yaw = yaw;
    this.targetYaw = yaw;
    this.group.rotation.y = this.yaw;
    this.isSitting = false;
    this.isGrounded = true;
    this.currentGroundY = sy;
    this.currentAction = "idle";
    this.currentSpeedKmh = 0;
    this.rig.applyPose("idle", this.animTime, true);
    this.rig.updateShadowHeight(this.position.y, this.currentGroundY);
  }

  public toggleSitting(seatPos?: THREE.Vector3, seatRotY?: number) {
    if (!this.isSitting) {
      this.savedStandingPos.copy(this.position);
      this.isSitting = true;
      this.velocity.set(0, 0, 0);
      if (seatPos) {
        this.position.copy(seatPos);
        this.currentGroundY = seatPos.y;
      }
      if (seatRotY !== undefined) {
        this.yaw = seatRotY;
        this.targetYaw = seatRotY;
        this.group.rotation.y = seatRotY;
      }
      this.currentAction = "sit_floor";
      this.rig.applyPose("sit_floor", this.animTime, true);
      this.rig.updateShadowHeight(this.position.y, this.currentGroundY);
    } else {
      this.isSitting = false;
      this.rig.setHeldPlaque();
      this.position.copy(this.savedStandingPos);
      this.isGrounded = true;
      this.currentGroundY = this.savedStandingPos.y;
      this.currentAction = "idle";
      this.rig.applyPose("idle", this.animTime, true);
      this.rig.updateShadowHeight(this.position.y, this.currentGroundY);
    }
  }

  public getFootWorldBottomY(): number {
    if (this.isSitting) return this.position.y + 0.01;
    const legPose = computeGaitLegPose(this.currentAction, this.animTime);
    const pelvisY =
      this.currentAction === "sit"
        ? CALF_LEN + FOOT_SOLE_OFFSET
        : !this.isGrounded || this.currentAction === "jump"
          ? this.rig.pelvis.position.y
          : solveStandingPelvisY(legPose);
    return this.position.y + computeLowestFootY(pelvisY, legPose);
  }

  public update(
    delta: number,
    input: PlayerInput,
    camera: THREE.Camera,
    checkCollision: (pos: THREE.Vector3) => boolean,
    getGroundHeight: (x: number, z: number) => number,
    cameraRelative = true,
  ) {
    // Substeps prevent tunnelling at low FPS, for walking and vertical jumps alike.
    if (delta > 1 / 60) {
      const steps = Math.min(60, Math.ceil(Math.min(delta, 0.5) * 60));
      for (let i = 0; i < steps; i++)
        this.update(
          Math.min(delta, 0.5) / steps,
          input,
          camera,
          checkCollision,
          getGroundHeight,
          cameraRelative,
        );
      return;
    }
    if (this.celebrateTimer > 0) this.celebrateTimer -= delta;
    if (this.waveTimer > 0) this.waveTimer -= delta;
    if (this.photoTimer > 0) this.photoTimer -= delta;

    if (this.isSitting) {
      this.animTime += delta * 1.5;
      this.currentAction = "sit_floor";
      this.currentSpeedKmh = 0;
      this.rig.applyPose("sit_floor", this.animTime, true);
      this.rig.updateShadowHeight(this.position.y, this.currentGroundY);
      return;
    }

    if (cameraRelative) camera.getWorldDirection(_camForward);
    else _camForward.set(0, 0, -1);
    _camForward.y = 0;
    if (_camForward.lengthSq() < 1e-6) _camForward.set(0, 0, -1);
    _camForward.normalize();
    _camRight.crossVectors(_camForward, _upAxis).normalize();

    _moveDir.set(0, 0, 0);
    if (input.forward) _moveDir.add(_camForward);
    if (input.backward) _moveDir.sub(_camForward);
    if (input.right) _moveDir.add(_camRight);
    if (input.left) _moveDir.sub(_camRight);

    const isMoving = _moveDir.lengthSq() > 0.001;
    let currentSpeed = 0;

    if (isMoving) {
      _moveDir.normalize();
      if (input.sprint) {
        currentSpeed = this.sprintSpeed;
        this.currentAction = "sprint";
        this.currentSpeedKmh = 12;
      } else {
        currentSpeed = this.walkSpeed;
        this.currentAction = "walk";
        this.currentSpeedKmh = 5;
      }
      this.targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
    } else {
      this.currentSpeedKmh = 0;
      if (this.celebrateTimer > 0) this.currentAction = "celebrate";
      else if (this.photoTimer > 0) this.currentAction = "photo";
      else if (this.waveTimer > 0) this.currentAction = "wave";
      else this.currentAction = "idle";
    }

    let angleDiff = this.targetYaw - this.yaw;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    this.yaw += angleDiff * Math.min(1.0, delta * 14);
    this.group.rotation.y = this.yaw;

    if (input.jump && this.isGrounded) {
      this.velocity.y = 6.2;
      this.isGrounded = false;
      this.currentAction = "jump";
    }

    if (!this.isGrounded) {
      this.velocity.y -= 19.8 * delta;
      this.currentAction = "jump";
    }

    _nextPos.copy(this.position);
    if (isMoving) {
      _nextPos.x += _moveDir.x * currentSpeed * delta;
      _nextPos.z += _moveDir.z * currentSpeed * delta;
    }
    _nextPos.y += this.velocity.y * delta;

    if (
      !checkCollision(_nextPos) &&
      getGroundHeight(_nextPos.x, _nextPos.z) <= this.position.y + 0.2
    ) {
      this.position.x = _nextPos.x;
      this.position.z = _nextPos.z;
    } else {
      // Slide along a wall instead of locking both movement axes at its corner.
      const desiredZ = _nextPos.z;
      _nextPos.z = this.position.z;
      if (
        !checkCollision(_nextPos) &&
        getGroundHeight(_nextPos.x, _nextPos.z) <= this.position.y + 0.2
      )
        this.position.x = _nextPos.x;
      _nextPos.x = this.position.x;
      _nextPos.z = desiredZ;
      if (
        !checkCollision(_nextPos) &&
        getGroundHeight(_nextPos.x, _nextPos.z) <= this.position.y + 0.2
      )
        this.position.z = desiredZ;
    }

    const verticalProbe = this.position.clone();
    verticalProbe.y = _nextPos.y;
    if (
      this.velocity.y > 0 &&
      checkCollision(verticalProbe) &&
      !checkCollision(this.position)
    ) {
      _nextPos.y = this.position.y;
      this.velocity.y = 0;
    }
    const groundY = getGroundHeight(this.position.x, this.position.z);
    this.currentGroundY = groundY;

    if (_nextPos.y <= groundY) {
      this.position.y = groundY;
      this.velocity.y = 0;
      this.isGrounded = true;
    } else {
      this.position.y = _nextPos.y;
      this.isGrounded = false;
    }

    this.animTime += delta * (currentSpeed > 0 ? currentSpeed * 1.55 : 2.1);
    this.rig.applyPose(this.currentAction, this.animTime, this.isGrounded);
    this.rig.updateShadowHeight(this.position.y, groundY);
  }
}
