/* eslint-disable react/no-unknown-property */
import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, extend, useFrame } from '@react-three/fiber';
import { useGLTF, useTexture, Environment, Lightformer } from '@react-three/drei';
import { BallCollider, CuboidCollider, interactionGroups, Physics, RigidBody, useRapier, useRopeJoint, useSphericalJoint } from '@react-three/rapier';
import { MeshLineGeometry, MeshLineMaterial } from 'meshline';
import * as THREE from 'three';

import badgeModel from '../../../assets/3d/badge.glb';
import cardImage from '../../../assets/textures/badge-card.webp';
import glowImage from '../../../assets/textures/badge-glow.webp';
import glossImage from '../../../assets/textures/badge-gloss.webp';
import shadowImage from '../../../assets/textures/badge-shadow.webp';
import strapImage from '../../../assets/textures/lanyard-jason.webp';
import './Lanyard.css';

extend({ MeshLineGeometry, MeshLineMaterial });

const HOOK_Y = 5;
/** The strap is three pieces of this length. */
const PIECE = 1;
/** From the end of the strap down to the middle of the card. */
const CARD_DROP = 1.5;
const REACH = PIECE * 3;
/** The card swings in from this angle, already hanging from a straight strap, so nothing snaps into place. */
const START_ANGLE = 1.2;
/** Frames to draw before the swing starts, so the pictures are ready and the first frames don't stutter. */
const WARM_UP_FRAMES = 6;
/** Seconds the light behind the card takes to come up. */
const LIGHT_FADE = 0.7;
const PHYSICS_STEP = 1 / 60;
/** After a hiccup the badge continues where it was instead of jumping ahead. */
const LONGEST_FRAME = 1 / 20;
/** How strongly the card turns to face forward. */
const TURN_FORCE = 0.35;
/** Distance from the hook to the middle of the card when the strap is straight. */
const TAUT = REACH + CARD_DROP;
/** The strap stretches when pulled: easily at first, then harder, up to this much extra length. */
const MAX_STRETCH = 1.6;
const SPRING_FORCE = 50;
/** Keeps the card from flying up so fast that the strap folds. */
const MAX_LAUNCH_SPEED = 8;
/** While held, the card turns to follow the strap between these distances from the hook. */
const FOLLOW_FROM = 2.4;
const FOLLOW_TO = 4;
/** The card turns this much toward the pointer, and sways this much on its own, so its gloss catches the light. */
const POINTER_TURN = 0.38;
const IDLE_TURN = 0.09;
/** The model is as thin as paper. This gives it the thickness of a plastic card. */
const CARD_THICKNESS = 5;
const GLOSS_SCALE = [1, 1, CARD_THICKNESS + 0.4];
const GLARE_SCALE = [1, 1, CARD_THICKNESS + 0.6];
/** Where the card's shadow falls on the light behind it. */
const SHADOW_OFFSET = new THREE.Vector3(0.2, -0.26, -0.6);
/** The glare slides this far across the plastic as the card turns, tilts and moves. */
const GLARE_SLIDE = { turn: 1.5, tilt: 0.35, move: 0.1 };
const GLARE_START = -0.42;
/** Moving the pointer less than this many pixels counts as a click, not a drag. */
const CLICK_DISTANCE = 6;
/** The card image fills the top part of the square that the 3D model expects. */
const CARD_IMAGE_SCALE = 2048 / 1552;

const NO_COLLISIONS = interactionGroups(0, []);
const BODY = { type: 'dynamic', canSleep: true, colliders: false, angularDamping: 3, linearDamping: 3 };

const createPose = () => ({
  /** End of the strap first, hook last. */
  strap: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
  position: new THREE.Vector3(),
  rotation: new THREE.Quaternion(),
});

/** How far the card is turned from `yaw`, from -1 to 1. */
const turnedAway = ({ y, w }, yaw) => {
  const sin = Math.sin(yaw / 2);
  const cos = Math.cos(yaw / 2);
  const away = y * cos - w * sin;
  return w * cos + y * sin < 0 ? -away : away;
};

const Z_AXIS = new THREE.Vector3(0, 0, 1);
const HALF_TURN = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
const HOOK = new THREE.Vector3(0, HOOK_Y, 0);
const STILL = { x: 0, y: 0, z: 0 };

const prepareCard = (texture) => {
  texture.flipY = false;
  texture.repeat.set(1, CARD_IMAGE_SCALE);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
};
const prepareGloss = (texture) => {
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
};
const prepareStrap = (texture) => {
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
};

/** `isOnScreen` stops all drawing while the badge can't be seen; `hasArrived` starts the swing. */
export default function Lanyard({ position = [0, 0, 30], gravity = [0, -40, 0], fov = 16, isOnScreen = true, hasArrived = true }) {
  return (
    <div className="lanyard-wrapper">
      {/* flat: show the card's real colors instead of a film look. */}
      <Canvas
        flat
        shadows
        camera={{ position, fov }}
        dpr={[1, 2]}
        gl={{ alpha: true }}
        frameloop={isOnScreen ? 'always' : 'never'}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        {/* Wait for the files in here: if the whole canvas waits, development mode destroys it. */}
        <Suspense fallback={null}>
          <ambientLight intensity={1.4} />
          <directionalLight
            position={[-4, 9, 11]}
            intensity={2}
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-camera-left={-4}
            shadow-camera-right={4}
            shadow-camera-top={4}
            shadow-camera-bottom={-4}
            shadow-bias={-0.0004}
            shadow-radius={3}
          />
          {/* Paused because Badge moves time forward itself. */}
          <Physics gravity={gravity} timeStep="vary" paused numSolverIterations={12}>
            <Badge hasArrived={hasArrived} />
          </Physics>
          {/* Lamps above and beside the card, for the metal and the edges of the plastic. */}
          <Environment resolution={256}>
            <Lightformer intensity={1.4} color="#9cc0ff" position={[0, 12, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[20, 20, 1]} />
            <Lightformer intensity={2.4} color="white" position={[-12, 2, 2]} rotation={[0, Math.PI / 2, 0]} scale={[8, 14, 1]} />
            <Lightformer intensity={1.2} color="white" position={[12, 0, 3]} rotation={[0, -Math.PI / 2, 0]} scale={[4, 14, 1]} />
          </Environment>
        </Suspense>
      </Canvas>
    </div>
  );
}

function Badge({ hasArrived }) {
  const band = useRef();
  const hook = useRef();
  const j1 = useRef();
  const j2 = useRef();
  const j3 = useRef();
  const card = useRef();
  const cardView = useRef();
  const shadow = useRef();
  const gloss = useRef();
  const light = useRef();
  const warmUp = useRef(0);
  const isFlipped = useRef(false);

  const { nodes } = useGLTF(badgeModel);
  const cardTexture = useTexture(cardImage, prepareCard);
  const strapTexture = useTexture(strapImage, prepareStrap);
  const [glowTexture, shadowTexture] = useTexture([glowImage, shadowImage]);
  const glossTexture = useTexture(glossImage, prepareGloss);
  const { step } = useRapier();

  const [curve] = useState(() => {
    const path = new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]);
    path.curveType = 'chordal';
    return path;
  });
  const [scratch] = useState(() => ({ point: new THREE.Vector3(), direction: new THREE.Vector3(), turn: new THREE.Quaternion() }));
  /** While held or springing back: where the card is, measured from the hook. */
  const [hold] = useState(() => ({ offset: new THREE.Vector3(), rotation: new THREE.Quaternion(), speed: 0, launch: null }));
  // The last two physics steps. What is drawn lies between them, so motion is smooth at any screen speed.
  const [motion] = useState(() => ({ before: createPose(), after: createPose(), time: 0, isReady: false }));
  const [dragged, drag] = useState(null);
  const [isSpringingBack, setIsSpringingBack] = useState(false);
  const isHeld = Boolean(dragged) || isSpringingBack;
  const [hovered, hover] = useState(false);

  // Visitors who turn animations off get a badge that already hangs still.
  const [isStill] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const angle = isStill ? 0 : START_ANGLE;
  const along = (distance) => [Math.sin(angle) * distance, -Math.cos(angle) * distance, 0];

  useRopeJoint(hook, j1, [[0, 0, 0], [0, 0, 0], PIECE]);
  useRopeJoint(j1, j2, [[0, 0, 0], [0, 0, 0], PIECE]);
  useRopeJoint(j2, j3, [[0, 0, 0], [0, 0, 0], PIECE]);
  useSphericalJoint(j3, card, [[0, 0, 0], [0, CARD_DROP, 0]]);

  useEffect(() => {
    if (!hovered) return;
    document.body.style.cursor = dragged ? 'grabbing' : 'grab';
    return () => void (document.body.style.cursor = 'auto');
  }, [hovered, dragged]);

  useFrame((state, delta) => {
    if (!hook.current || !card.current) return;

    if (dragged) {
      const { point, direction } = scratch;
      point.set(state.pointer.x, state.pointer.y, 0.5).unproject(state.camera);
      direction.copy(point).sub(state.camera.position).normalize();
      point.add(direction.multiplyScalar(state.camera.position.length())).sub(dragged).sub(HOOK);
      const extra = point.length() - TAUT;
      if (extra > 0) point.setLength(TAUT + MAX_STRETCH * (1 - Math.exp(-extra / MAX_STRETCH)));
      hold.offset.copy(point);
      hold.speed = 0;
    }

    /** Moves the held card one physics step, and keeps a tight strap straight. */
    const moveHeldCard = () => {
      const { offset, rotation } = hold;
      const { point, turn } = scratch;
      if (!dragged) {
        const length = offset.length();
        hold.speed += (length - TAUT) * SPRING_FORCE * PHYSICS_STEP;
        const nextLength = Math.max(TAUT, length - hold.speed * PHYSICS_STEP);
        offset.setLength(nextLength);
        if (nextLength === TAUT) {
          hold.launch = offset.clone().setLength(-Math.min(hold.speed, MAX_LAUNCH_SPEED));
          setIsSpringingBack(false);
        }
      }

      const follow = THREE.MathUtils.smoothstep(offset.length(), FOLLOW_FROM, FOLLOW_TO);
      turn.setFromAxisAngle(Z_AXIS, Math.atan2(offset.x, -offset.y) * follow);
      if (isFlipped.current) turn.multiply(HALF_TURN);
      rotation.copy(card.current.rotation()).slerp(turn, 0.25);
      card.current.wakeUp();
      card.current.setNextKinematicRotation(rotation);
      card.current.setNextKinematicTranslation(point.copy(offset).add(HOOK));

      const strapEnd = point.set(0, CARD_DROP, 0).applyQuaternion(rotation).add(offset);
      const isTight = strapEnd.length() > REACH * 0.98;
      [j1, j2, j3].forEach((ref, index) => {
        ref.current.wakeUp();
        if (!isTight) return;
        const part = (index + 1) / 3;
        ref.current.setTranslation({ x: strapEnd.x * part, y: HOOK_Y + strapEnd.y * part, z: strapEnd.z * part });
        ref.current.setLinvel(STILL);
      });
    };

    /** The way the card wants to face: its chosen side, turned a little toward the pointer. */
    const getYaw = () => {
      const side = isFlipped.current ? Math.PI : 0;
      if (isStill) return side;
      if (!hovered) return side + Math.sin(state.clock.elapsedTime * 0.9) * IDLE_TURN;
      const { point } = scratch;
      point.set(state.pointer.x, 0, 0.5).unproject(state.camera).sub(state.camera.position);
      const pointerX = (point.x / -point.z) * state.camera.position.z;
      return side + THREE.MathUtils.clamp(pointerX - card.current.translation().x, -1, 1) * POINTER_TURN;
    };

    const { before, after } = motion;
    const readPose = () => {
      [j3, j2, j1, hook].forEach((ref, index) => after.strap[index].copy(ref.current.translation()));
      after.position.copy(card.current.translation());
      after.rotation.copy(card.current.rotation());
    };
    const keepPose = () => {
      before.strap.forEach((point, index) => point.copy(after.strap[index]));
      before.position.copy(after.position);
      before.rotation.copy(after.rotation);
    };

    if (!motion.isReady) {
      readPose();
      keepPose();
      motion.isReady = true;
      cardView.current.visible = shadow.current.visible = true;
    }

    if (warmUp.current < WARM_UP_FRAMES) {
      if (hasArrived) warmUp.current += 1;
    } else {
      // The light comes up with the card, so it never shines on an empty wall.
      light.current.opacity = Math.min(1, light.current.opacity + Math.min(delta, LONGEST_FRAME) / LIGHT_FADE);
      motion.time += Math.min(delta, LONGEST_FRAME);
      while (motion.time >= PHYSICS_STEP) {
        keepPose();
        if (isHeld) {
          moveHeldCard();
        } else if (card.current.isDynamic()) {
          if (hold.launch) card.current.setLinvel(hold.launch, true);
          hold.launch = null;
          const spin = card.current.angvel();
          card.current.setAngvel({ x: spin.x, y: spin.y - turnedAway(card.current.rotation(), getYaw()) * TURN_FORCE, z: spin.z }, true);
        }
        step(PHYSICS_STEP);
        readPose();
        motion.time -= PHYSICS_STEP;
      }
    }

    const blend = motion.time / PHYSICS_STEP;
    cardView.current.position.lerpVectors(before.position, after.position, blend);
    cardView.current.quaternion.slerpQuaternions(before.rotation, after.rotation, blend);
    shadow.current.position.copy(cardView.current.position).add(SHADOW_OFFSET);
    const { x, y, z, w } = cardView.current.quaternion;
    shadow.current.rotation.z = Math.abs(w) > Math.abs(y) ? 2 * Math.atan2(z, w) : 2 * Math.atan2(x, y);
    gloss.current.map.offset.x =
      GLARE_START + 2 * (w * y - x * z) * GLARE_SLIDE.turn + shadow.current.rotation.z * GLARE_SLIDE.tilt + cardView.current.position.x * GLARE_SLIDE.move;
    curve.points.forEach((point, index) => point.lerpVectors(before.strap[index], after.strap[index], blend));
    band.current.geometry.setPoints(curve.getPoints(32));
  });

  return (
    <>
      <group position={[0, HOOK_Y, 0]}>
        <RigidBody ref={hook} {...BODY} type="fixed" />
        {[j1, j2, j3].map((ref, index) => (
          <RigidBody key={index} ref={ref} {...BODY} position={along(PIECE * (index + 1))}>
            <BallCollider args={[0.1]} collisionGroups={NO_COLLISIONS} />
          </RigidBody>
        ))}
        <RigidBody ref={card} {...BODY} position={along(REACH + CARD_DROP)} rotation={[0, 0, angle]} type={isHeld ? 'kinematicPosition' : 'dynamic'}>
          <CuboidCollider args={[0.8, 1.125, 0.01]} collisionGroups={NO_COLLISIONS} />
        </RigidBody>
      </group>
      {/* A soft light on the wall behind the card, and the card's shadow on it. */}
      <mesh position={[0, 0.25, -0.9]} renderOrder={-2}>
        <planeGeometry args={[5, 4.9]} />
        <meshBasicMaterial ref={light} map={glowTexture} opacity={0} transparent depthWrite={false} />
      </mesh>
      <mesh ref={shadow} visible={false} renderOrder={-1} frustumCulled={false}>
        <planeGeometry args={[2.85, 3.32]} />
        <meshBasicMaterial map={shadowTexture} transparent depthWrite={false} />
      </mesh>
      {/* Hidden until the first frame puts it in place, or it would flash in the middle. */}
      <group ref={cardView} visible={false}>
        <group
          scale={2.25}
          position={[0, -1.2, -0.05]}
          onPointerOver={() => hover(true)}
          onPointerOut={() => hover(false)}
          onClick={(event) => {
            if (event.delta > CLICK_DISTANCE) return;
            isFlipped.current = !isFlipped.current;
            card.current.wakeUp();
          }}
          onPointerUp={(event) => {
            event.target.releasePointerCapture(event.pointerId);
            drag(null);
            setIsSpringingBack(hold.offset.length() > TAUT + 0.02);
          }}
          onPointerDown={(event) => {
            event.target.setPointerCapture(event.pointerId);
            setIsSpringingBack(false);
            drag(new THREE.Vector3().copy(event.point).sub(card.current.translation()));
          }}
        >
          {/* Drawn even while off screen, so everything is loaded before the swing starts. */}
          <mesh geometry={nodes.card.geometry} scale-z={CARD_THICKNESS} castShadow receiveShadow frustumCulled={false}>
            <meshStandardMaterial map={cardTexture} roughness={0.8} metalness={0} envMapIntensity={0} />
          </mesh>
          {/* The plastic over the print. It only adds light, so the picture underneath keeps its colors. */}
          <mesh geometry={nodes.card.geometry} position-z={-0.0006} scale={GLOSS_SCALE} renderOrder={1} frustumCulled={false}>
            <meshStandardMaterial color="#5c6068" metalness={1} roughness={0.05} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh geometry={nodes.card.geometry} position-z={-0.0009} scale={GLARE_SCALE} renderOrder={2} frustumCulled={false}>
            <meshBasicMaterial ref={gloss} map={glossTexture} opacity={0.3} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          {[nodes.clip, nodes.clamp].map(({ name, geometry }) => (
            <mesh key={name} geometry={geometry} castShadow receiveShadow frustumCulled={false}>
              <meshStandardMaterial color="#eef2f8" metalness={1} roughness={0.28} envMapIntensity={2.6} />
            </mesh>
          ))}
        </group>
      </group>
      <mesh ref={band} frustumCulled={false}>
        <meshLineGeometry />
        <meshLineMaterial color="white" depthTest={false} resolution={[1000, 1000]} useMap map={strapTexture} repeat={[-4, 1]} lineWidth={1} />
      </mesh>
    </>
  );
}
