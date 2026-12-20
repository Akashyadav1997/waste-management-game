import { Html } from '@react-three/drei';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Block, Cylinder } from './ShopModels';

// Four rounded rectangular rings form the tapered outer wall, lip and inner wall.
// The open top is actual geometry, so it has depth from the game's elevated camera.
function createBody() {
  const positions: number[] = [];
  const indices: number[] = [];
  const rings = [
    { w: .65, d: .55, y: .2 }, { w: .85, d: .73, y: 1.34 },
    { w: .75, d: .63, y: 1.34 }, { w: .55, d: .45, y: .28 },
  ];
  const segments = 8;
  const ringSize = 4 * (segments + 1);
  for (const { w, d, y } of rings) {
    const radius = .13;
    const corners = [[w / 2 - radius, d / 2 - radius], [-w / 2 + radius, d / 2 - radius], [-w / 2 + radius, -d / 2 + radius], [w / 2 - radius, -d / 2 + radius]];
    corners.forEach(([cx, cz], corner) => {
      for (let j = 0; j <= segments; j++) {
        const angle = (corner + j / segments) * Math.PI / 2;
        positions.push(cx + Math.cos(angle) * radius, y, cz + Math.sin(angle) * radius);
      }
    });
  }
  for (let ring = 0; ring < rings.length - 1; ring++) {
    for (let j = 0; j < ringSize; j++) {
      const a = ring * ringSize + j;
      const b = ring * ringSize + (j + 1) % ringSize;
      const c = a + ringSize;
      const d = b + ringSize;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.addGroup(0, ringSize * 12, 0);
  geometry.addGroup(ringSize * 12, ringSize * 6, 1);
  return geometry;
}
export function ShopDustbin({ color, symbol, selected, scale = .86, label }: { color: string; symbol?: string; selected: boolean; scale?: number; label?: THREE.Texture }) {
  const body = useMemo(createBody, []);
  const shade = useMemo(() => new THREE.Color(color).multiplyScalar(.76).getStyle(), [color]);
  useEffect(() => () => body.dispose(), [body]);
  return <group scale={scale} rotation={[0, 0, 0]}>
    <mesh geometry={body} castShadow receiveShadow>
      <meshStandardMaterial attach="material-0" color={color} roughness={.34} side={THREE.DoubleSide} />
      <meshStandardMaterial attach="material-1" color={shade} roughness={.8} side={THREE.DoubleSide} />
    </mesh>
    <Block at={[0, .25, 0]} size={[.56, .09, .46]} color={shade} />
    {/* A thick moulded rim surrounding the hollow mouth. */}
    {[-1, 1].map(side => <group key={side}>
      <Block at={[0, 1.35, side * .365]} size={[.93, .09, .085]} color={color} radius={.025} />
      <Block at={[side * .425, 1.35, 0]} size={[.085, .09, .7]} color={color} radius={.025} />
      <Block at={[side * .445, 1.12, -.02]} size={[.09, .09, .25]} color={shade} radius={.025} />
      <Block at={[side * .29, .71, .319]} size={[.027, .73, .022]} color={shade} radius={.008} rotation={[.08, 0, 0]} />
    </group>)}
    {/* Rear hinge: the lid swings up and back, not down into the opening. */}
    <Cylinder at={[0, 1.4, -.365]} radius={.055} height={.96} color={shade} rotation={[0, 0, Math.PI / 2]} />
    <group position={[0, 1.4, -.365]} rotation={[-2.3, 0, 0]}>
      <Block at={[0, 0, .39]} size={[.94, .105, .79]} color={color} radius={.07} />
      <Block at={[0, -.052, .39]} size={[.75, .035, .58]} color={shade} radius={.035} />
      <Block at={[0, -.075, .39]} size={[.025, .025, .57]} color={color} radius={.008} />
      <Block at={[0, -.075, .39]} size={[.7, .025, .025]} color={color} radius={.008} />
      <Block at={[0, .105, .7]} size={[.34, .07, .075]} color={shade} radius={.02} />
      {[-.135, .135].map(x => <Block key={x} at={[x, .06, .7]} size={[.065, .1, .075]} color={shade} radius={.02} />)}
    </group>
    {/* Rear pull handle and a full axle with visible rubber wheels. */}
    <Block at={[0, 1.21, -.44]} size={[.56, .075, .09]} color={shade} radius={.025} />
    <Cylinder at={[0, .18, -.19]} radius={.045} height={.93} color="#737d78" metal={.5} rotation={[0, 0, Math.PI / 2]} />
    {[-1, 1].map(side => <group key={side}>
      <Cylinder at={[side * .4, .18, -.19]} radius={.18} height={.14} color="#263431" rotation={[0, 0, Math.PI / 2]} />
      <Cylinder at={[side * .48, .18, -.19]} radius={.09} height={.015} color="#86928a" metal={.4} rotation={[0, 0, Math.PI / 2]} />
      <Block at={[side * .24, .125, .21]} size={[.1, .18, .12]} color={shade} radius={.02} />
    </group>)}
    <Block at={[0, .79, .335]} size={[.53, .47, .035]} color="#fffdf1" radius={.07} rotation={[.08, 0, 0]} />
    {label ? <mesh position={[0, .79, .36]} rotation={[.08, 0, 0]}><planeGeometry args={[.5, .44]} /><meshBasicMaterial map={label} transparent /></mesh> :
      <Html position={[0, .81, .37]} center zIndexRange={[2, 0]}><span className="shop-bin-symbol" aria-hidden="true">{({ W: '♻', D: '♻', S: '✚', '!': '!', E: '↯' } as Record<string, string>)[symbol ?? ''] ?? symbol}</span></Html>}
    <Block at={[0, .35, .29]} size={[.29, .045, .07]} color={shade} radius={.012} />
    {selected && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .015, 0]}><ringGeometry args={[.55, .58, 48]} /><meshBasicMaterial color="#fff2b4" /></mesh>}
  </group>;
}
