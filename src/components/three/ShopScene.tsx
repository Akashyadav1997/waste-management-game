import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { ShopDustbin } from './ShopDustbin';
import { Block, Ball, Cylinder, ShopObject } from './ShopModels';
import type { ShopItem } from '../../data/shop/catalogue';

export type ShopSceneProps = {
  salon: boolean;
  items: ShopItem[];
  bins: { id: string; color: string; symbol: string }[];
  selectedId?: string;
  sortedIds: string[];
  reducedMotion: boolean;
  lowQuality: boolean;
  renderItem: (item: ShopItem, art?: ReactNode) => ReactNode;
  renderBin: (id: string, art?: ReactNode) => ReactNode;
};
function Mirror({ width, height, color, z }: { width: number; height: number; color: string; z: number }) {
  const shape = useMemo(() => {
    const shape = new THREE.Shape();
    const r = width / 2;
    shape.moveTo(-r, -height / 2 + .12);
    shape.lineTo(-r, height / 2 - r);
    shape.absarc(0, height / 2 - r, r, Math.PI, 0, true);
    shape.lineTo(r, -height / 2 + .12);
    shape.quadraticCurveTo(r, -height / 2, r - .12, -height / 2);
    shape.lineTo(-r + .12, -height / 2);
    shape.quadraticCurveTo(-r, -height / 2, -r, -height / 2 + .12);
    return shape;
  }, [width, height]);
  return <mesh position={[0, 2.65, z]} castShadow><extrudeGeometry args={[shape, { depth: .035, bevelEnabled: false, curveSegments: 32 }]} /><meshStandardMaterial color={color} metalness={.18} roughness={.4} /></mesh>;
}
function Plant({ at, scale = 1 }: { at: [number, number, number]; scale?: number }) {
  return <group position={at} scale={scale}><Cylinder at={[0, .3, 0]} height={.6} radius={.32} top={.43} color="#b9795b" /><Cylinder at={[0, .85, 0]} height={1.2} radius={.035} color="#526c43" />{Array.from({ length: 7 }, (_, i) => <group key={i} rotation={[0, i * 2.4, .3]}><Ball at={[.18, .65 + i * .12, 0]} scale={[2, .32, .7]} radius={.24} color={i % 2 ? '#738d56' : '#4b7059'} /></group>)}</group>;
}
function Lamp({ x }: { x: number }) {
  return <group position={[x, 4.05, -1.8]}><Cylinder at={[0, .6, 0]} radius={.018} height={1.2} color="#554f3d" /><Cylinder radius={.45} top={.13} height={.5} color="#ba9455" metal={.45} /><Cylinder at={[0, -.26, 0]} radius={.4} height={.015} color="#fff0c4" /></group>;
}
function Room({ salon, compact }: { salon: boolean; compact: boolean }) {
  const wood = salon ? '#bd9572' : '#c19467';
  const edge = compact ? 3.6 : 5.7;
  return <>
    <Block at={[0, -.18, 0]} size={[30, .3, 30]} color={salon ? '#c8c9b7' : '#ded1b8'} />
    <Block at={[0, 3, -4]} size={[18, 6.3, .25]} color={salon ? '#e8d8c5' : '#f0dfc1'} />
    <Block at={[0, .65, -3.8]} size={[18, 1.3, .1]} color={salon ? '#77958c' : '#b67f6e'} />
    <Block at={[0, 1.34, -3.68]} size={[18, .045, .1]} color="#d2b483" metal={.3} />
    {Array.from({ length: 17 }, (_, i) => <Block key={i} at={[(i - 8) * .75, .65, -3.7]} size={[.025, 1.22, .025]} color={salon ? '#a5b5a3' : '#d8a997'} />)}
    <Lamp x={-3.3} /><Lamp x={3.3} />
    {salon ? <>
      {[-2.8, 0, 2.8].map((x, i) => <group key={x} position={[x, 0, -3.52]}>
        <Mirror width={1.95} height={2.15} color="#bda16e" z={0} />
        <Mirror width={1.75} height={1.96} color="#b7d5ce" z={.05} />
        <Block at={[-.35, 2.7, .1]} size={[.06, 1.2, .01]} color="#dfede3" rotation={[0, 0, -.5]} />
        <Block at={[0, 1.55, .23]} size={[2.2, .16, .8]} color={wood} />
        <group position={[.7, 1.65, .25]} scale={.55}><ShopObject name="Empty shampoo bottle" /></group>
        <group position={[0, 0, 1.2]}>
          <Cylinder at={[0, .08, 0]} radius={.48} height={.12} color="#7a817b" metal={.6} />
          <Cylinder at={[0, .42, 0]} radius={.07} height={.7} color="#b9c1b8" metal={.7} />
          <Block at={[0, .81, 0]} size={[.95, .22, .83]} color={i % 2 ? '#cd9c8b' : '#6f9187'} radius={.1} />
          <Block at={[0, 1.16, -.37]} size={[.96, .75, .18]} color={i % 2 ? '#cd9c8b' : '#6f9187'} radius={.13} />
          {[-.53, .53].map(s => <Block key={s} at={[s, 1.05, 0]} size={[.12, .14, .7]} color="#bca477" metal={.35} />)}
        </group>
      </group>)}
    </> : <>
      {Array.from({ length: 13 }, (_, i) => <group key={i} position={[(i - 6) * .72, 3.65, -3.2]}><Block size={[.72, .13, 1.1]} color={i % 2 ? '#fff0d0' : '#c98e8b'} rotation={[.18, 0, 0]} /><Ball at={[0, -.19, .52]} scale={[1, .5, .12]} radius={.36} color={i % 2 ? '#fff0d0' : '#c98e8b'} /></group>)}
      <Block at={[0, 2.5, -3.1]} size={[3.4, 1.5, .15]} color="#54786b" />
      <Html position={[0, 2.6, -2.98]} center zIndexRange={[1, 0]}><div className="shop-room-sign" aria-hidden="true">The sweet shop<small>MADE WITH A LITTLE JOY</small></div></Html>
      {[-4, 4].map(x => <group key={x} position={[x, 0, -3.3]}>{[1.8, 2.8].map(y => <group key={y}><Block at={[0, y, 0]} size={[1.7, .12, .75]} color={wood} />{[-.5, 0, .5].map((s, i) => <group key={s} position={[s, y + .15, 0]}><Cylinder at={[0, .25, 0]} radius={.16} height={.5} color={['#e3b9a5', '#d5c58d', '#b7c5a2'][i]} /><Cylinder at={[0, .53, 0]} radius={.18} height={.06} color="#ae875c" /></group>)}</group>)}</group>)}
      <Block at={[0, .55, -2.5]} size={[4.6, 1.1, 1.1]} color="#a7b5a1" />
      <Block at={[0, 1.15, -2.5]} size={[4.8, .13, 1.2]} color="#f4e4c8" />
      {[-1.5, -.5, .5, 1.5].map((x, i) => <group key={x} position={[x, 1.22, -2.5]} scale={.65}><ShopObject name={i % 2 ? 'Cupcakes' : 'Cake'} /></group>)}
    </>}
    <Plant at={[-edge, 0, -1.4]} scale={1.2} /><Plant at={[edge, 0, -.8]} />
    <Block at={[edge + .7, 3, -3.65]} size={[1.7, 2.7, .12]} color="#b19b73" />
    <Block at={[edge + .7, 3, -3.55]} size={[1.5, 2.5, .05]} color="#c5e2dc" />
    <Block at={[edge + .7, 3, -3.5]} size={[.06, 2.5, .04]} color="#f5ecd6" />
    <Block at={[edge + .7, 3, -3.5]} size={[1.5, .06, .04]} color="#f5ecd6" />
    {/* A single continuous counter supports all the loose sorting objects. */}
    <Block at={[0, .45, 2.2]} size={[compact ? 6.1 : 9.2, .86, 6.9]} color={salon ? '#6b887c' : '#bb8a71'} radius={.2} />
    <Block at={[0, .93, 2.2]} size={[compact ? 6.35 : 9.45, .2, 7.1]} color="#e6c9a0" radius={.12} />
    <Block at={[0, 1.045, 2.2]} size={[compact ? 6.25 : 9.35, .045, 6.98]} color={salon ? '#f2e5cb' : '#eed8b2'} radius={.02} />
    {Array.from({ length: compact ? 14 : 22 }, (_, i) => <Block key={i} at={[(i - (compact ? 6.5 : 10.5)) * .4, .45, 5.66]} size={[.03, .7, .018]} color={salon ? '#8d9d89' : '#dbb397'} />)}
  </>;
}
function LooseItem({ item, selected, reducedMotion, scale, children }: { item: ShopItem; selected: boolean; reducedMotion: boolean; scale: number; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const invalidate = useThree(s => s.invalidate);
  useFrame(() => {
    if (!ref.current) return;
    const target = selected ? .3 : 0;
    ref.current.position.y = reducedMotion ? target : THREE.MathUtils.lerp(ref.current.position.y, target, .17);
    if (Math.abs(ref.current.position.y - target) > .001) invalidate();
  });
  return <><group ref={ref} scale={scale}><ShopObject name={item.name} /></group>{selected && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .012, 0]}><ringGeometry args={[.52, .55, 48]} /><meshBasicMaterial color="#b58d46" /></mesh>}{children}</>;
}
function Contents(props: ShopSceneProps) {
  const { size, camera } = useThree();
  const compact = size.width < 700;
  useLayoutEffect(() => {
    const cam = camera as THREE.OrthographicCamera;
    cam.position.set(0, 12.5, 13);
    cam.lookAt(0, 1.7, 1.85);
    cam.zoom = Math.min(size.width / (compact ? 6.7 : 10.2), size.height / 7.9);
    cam.updateProjectionMatrix();
  }, [camera, size.width, size.height, compact]);
  return <>
    <color attach="background" args={[props.salon ? '#e8dfce' : '#f0dfc2']} />
    <ambientLight intensity={.65} />
    <hemisphereLight args={['#fff4dc', '#9aa891', 1.2]} />
    <directionalLight position={[-3, 7, 5]} intensity={2.5} color="#fff0d5" castShadow={!props.lowQuality} shadow-mapSize={[1024, 1024]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-normalBias={.035} shadow-bias={-.0003} shadow-radius={3} shadow-intensity={.45} />
    <directionalLight position={[5, 3, 0]} intensity={.8} color="#dfefec" />
    <Room salon={props.salon} compact={compact} />
    {props.bins.map((bin, i) => <group key={bin.id} position={[(i - (props.bins.length - 1) / 2) * (compact ? 1.1 : 2), 1.08, -.95]}>
      <ShopDustbin scale={compact ? .98 : 1.13} color={bin.color} symbol={bin.symbol} selected={Boolean(props.selectedId)} />
      <Html position={[0, -.015, .45]} center zIndexRange={[12, 10]}>{props.renderBin(bin.id)}</Html>
    </group>)}
    {props.items.map((item, i) => props.sortedIds.includes(item.id) ? null : <group key={item.id} position={[(i % 3 - 1) * (compact ? 1.88 : 2.95), 1.08, i < 3 ? 1.3 : 4.65]} rotation={[0, (i % 3 - 1) * -.14, 0]}>
      <LooseItem item={item} selected={props.selectedId === item.id} reducedMotion={props.reducedMotion} scale={compact ? 2.05 : 2.35}>
        <Html position={[0, -.01, 1]} center zIndexRange={[15, 13]}>{props.renderItem(item)}</Html>
      </LooseItem>
    </group>)}
  </>;
}
export default function ShopScene(props: ShopSceneProps) {
  return <Canvas className="shop-three-canvas" orthographic frameloop="demand" shadows={!props.lowQuality} dpr={props.lowQuality ? 1 : [1, 1.5]} camera={{ near: .1, far: 60, zoom: 70 }} gl={{ antialias: !props.lowQuality, powerPreference: 'low-power' }} onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.1; gl.shadowMap.type = THREE.PCFShadowMap; }}><Contents {...props} /></Canvas>;
}
