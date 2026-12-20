import { useEffect, useRef } from 'react';
import { Circle, Group, Layer, Line, Rect, Shape } from 'react-konva';
import type Konva from 'konva';
import {
  computeBasketballThreePointCornerY,
  computePenaltyArcIntersection,
  metersToCanvas,
  type BasketballCourtSpec,
  type FootballPitchSpec,
  type FutsalPitchSpec,
  type PitchSpec,
  type ViewportTransform,
} from '../geometry/pitches';

const LINE_COLOR = 'rgba(244, 245, 240, 0.85)';
const LINE_SUBTLE = 'rgba(244, 245, 240, 0.45)';
const LINE_WIDTH = 1.75;
const REBOUND_WALL_COLOR = 'rgba(230, 174, 53, 0.72)';

interface PitchLayerProps {
  spec: PitchSpec;
  transform: ViewportTransform;
}

function StrokeArc({
  x,
  y,
  radius,
  startRad,
  endRad,
  anticlockwise = false,
  stroke = LINE_COLOR,
  strokeWidth = LINE_WIDTH,
  dash,
}: {
  x: number;
  y: number;
  radius: number;
  startRad: number;
  endRad: number;
  anticlockwise?: boolean;
  stroke?: string;
  strokeWidth?: number;
  dash?: number[];
}) {
  return (
    <Shape
      stroke={stroke}
      strokeWidth={strokeWidth}
      dash={dash}
      lineCap="round"
      sceneFunc={(ctx, shape) => {
        ctx.beginPath();
        ctx.arc(x, y, Math.max(radius, 0.1), startRad, endRad, anticlockwise);
        ctx.strokeShape(shape);
      }}
    />
  );
}

function FootballMarkings({
  spec,
  tx,
}: {
  spec: FootballPitchSpec;
  tx: ViewportTransform;
}) {
  const { scale, originX, originY } = tx;
  const wPx = spec.widthMeters * scale;
  const lPx = spec.lengthMeters * scale;
  const midX = originX + wPx / 2;
  const goalW = spec.goalWidthMeters * scale;
  const goalD = spec.goalDepthMeters * scale;

  const renderEnd = (isTop: boolean) => {
    const lineY = isTop ? originY : originY + lPx;
    const dir = isTop ? 1 : -1;

    if (spec.variant === 'cage') {
      const arcR = (spec.cageArcRadiusMeters ?? 5.5) * scale;
      const spotY = lineY + dir * spec.penaltySpotMeters * scale;
      return (
        <Group key={isTop ? 'cage-top' : 'cage-bot'}>
          {/* Goal frame outside goal line */}
          <Rect
            x={midX - goalW / 2}
            y={isTop ? lineY - goalD : lineY}
            width={goalW}
            height={goalD}
            stroke={LINE_COLOR}
            strokeWidth={LINE_WIDTH}
          />
          {/* D-arc penalty area */}
          <StrokeArc
            x={midX}
            y={lineY}
            radius={arcR}
            startRad={isTop ? 0 : Math.PI}
            endRad={isTop ? Math.PI : Math.PI * 2}
          />
          {/* Penalty spot */}
          <Circle x={midX} y={spotY} radius={Math.max(2.5, 0.18 * scale)} fill={LINE_COLOR} />
        </Group>
      );
    }

    const boxW = spec.penaltyBoxWidthMeters * scale;
    const boxD = spec.penaltyBoxDepthMeters * scale;
    const sixW = spec.goalAreaWidthMeters * scale;
    const sixD = spec.goalAreaDepthMeters * scale;
    const spotY = lineY + dir * spec.penaltySpotMeters * scale;
    const arcR = spec.penaltyArcRadiusMeters * scale;
    const arcGeom = computePenaltyArcIntersection(
      spec.penaltySpotMeters,
      spec.penaltyBoxDepthMeters,
      spec.penaltyArcRadiusMeters
    );
    const halfAngleRad = (arcGeom.halfAngleDeg * Math.PI) / 180;
    const arcStartRad = isTop ? Math.PI / 2 - halfAngleRad : -Math.PI / 2 - halfAngleRad;
    const arcEndRad = isTop ? Math.PI / 2 + halfAngleRad : -Math.PI / 2 + halfAngleRad;

    return (
      <Group key={isTop ? 'end-top' : 'end-bot'}>
        {/* Goal frame outside goal line */}
        <Rect
          x={midX - goalW / 2}
          y={isTop ? lineY - goalD : lineY}
          width={goalW}
          height={goalD}
          stroke={LINE_COLOR}
          strokeWidth={LINE_WIDTH}
        />
        {/* 18-yard penalty area */}
        <Rect
          x={midX - boxW / 2}
          y={isTop ? lineY : lineY - boxD}
          width={boxW}
          height={boxD}
          stroke={LINE_COLOR}
          strokeWidth={LINE_WIDTH}
        />
        {/* 6-yard goal area */}
        {sixW > 0 && sixD > 0 && (
          <Rect
            x={midX - sixW / 2}
            y={isTop ? lineY : lineY - sixD}
            width={sixW}
            height={sixD}
            stroke={LINE_COLOR}
            strokeWidth={LINE_WIDTH}
          />
        )}
        {/* Penalty spot */}
        <Circle x={midX} y={spotY} radius={Math.max(2.5, 0.18 * scale)} fill={LINE_COLOR} />
        {/* Exact IFAB penalty arc ("D") intersecting box front line at ±halfChord */}
        {arcGeom.sweepAngleDeg > 0 && (
          <StrokeArc
            x={midX}
            y={spotY}
            radius={arcR}
            startRad={arcStartRad}
            endRad={arcEndRad}
          />
        )}
        {/* Corner arcs */}
        <StrokeArc
          x={originX}
          y={lineY}
          radius={spec.cornerArcRadiusMeters * scale}
          startRad={isTop ? 0 : -Math.PI / 2}
          endRad={isTop ? Math.PI / 2 : 0}
        />
        <StrokeArc
          x={originX + wPx}
          y={lineY}
          radius={spec.cornerArcRadiusMeters * scale}
          startRad={isTop ? Math.PI / 2 : Math.PI}
          endRad={isTop ? Math.PI : Math.PI * 1.5}
        />
        {/* US Soccer dashed build-out line */}
        {spec.buildOutLineMeters !== undefined && (
          <Line
            points={[
              originX,
              lineY + dir * spec.buildOutLineMeters * scale,
              originX + wPx,
              lineY + dir * spec.buildOutLineMeters * scale,
            ]}
            stroke={LINE_SUBTLE}
            strokeWidth={1.5}
            dash={[8, 6]}
          />
        )}
      </Group>
    );
  };

  const stripeH = lPx / spec.stripeCount;

  return (
    <Group>
      {/* Mowed grass / astro-turf stripes clipped strictly to playing pitch bounds */}
      <Group
        clipX={originX}
        clipY={originY}
        clipWidth={wPx}
        clipHeight={lPx}
      >
        {Array.from({ length: spec.stripeCount }).map((_, idx) => (
          <Rect
            key={idx}
            x={originX}
            y={originY + idx * stripeH}
            width={wPx}
            height={stripeH + 0.5}
            fill={idx % 2 === 0 ? spec.colorA : spec.colorB}
          />
        ))}
      </Group>

      {/* Outer pitch touchlines & goal lines */}
      <Rect
        x={originX}
        y={originY}
        width={wPx}
        height={lPx}
        stroke={LINE_COLOR}
        strokeWidth={LINE_WIDTH}
      />

      {/* Top attacking end */}
      {renderEnd(true)}

      {/* Bottom end (full pitches) or halfway semicircle (attacking half) */}
      {spec.isHalf ? (
        <Group>
          <StrokeArc
            x={midX}
            y={originY + lPx}
            radius={spec.centerCircleRadiusMeters * scale}
            startRad={Math.PI}
            endRad={Math.PI * 2}
          />
          <Circle
            x={midX}
            y={originY + lPx}
            radius={Math.max(2.5, 0.2 * scale)}
            fill={LINE_COLOR}
          />
        </Group>
      ) : (
        <Group>
          {renderEnd(false)}
          <Line
            points={[originX, originY + lPx / 2, originX + wPx, originY + lPx / 2]}
            stroke={LINE_COLOR}
            strokeWidth={LINE_WIDTH}
          />
          <Circle
            x={midX}
            y={originY + lPx / 2}
            radius={spec.centerCircleRadiusMeters * scale}
            stroke={LINE_COLOR}
            strokeWidth={LINE_WIDTH}
          />
          <Circle
            x={midX}
            y={originY + lPx / 2}
            radius={Math.max(2.5, 0.2 * scale)}
            fill={LINE_COLOR}
          />
        </Group>
      )}
    </Group>
  );
}

function FutsalMarkings({
  spec,
  tx,
}: {
  spec: FutsalPitchSpec;
  tx: ViewportTransform;
}) {
  const { scale, originX, originY } = tx;
  const wPx = spec.widthMeters * scale;
  const lPx = spec.lengthMeters * scale;
  const midX = originX + wPx / 2;
  const goalW = spec.goalWidthMeters * scale;
  const goalD = spec.goalDepthMeters * scale;
  const arcR = spec.penaltyArcRadiusMeters * scale;
  const halfGoal = goalW / 2;

  const renderEnd = (isTop: boolean) => {
    const lineY = isTop ? originY : originY + lPx;
    const dir = isTop ? 1 : -1;
    const frontY = lineY + dir * arcR;
    return (
      <Group key={isTop ? 'futsal-top' : 'futsal-bot'}>
        <Rect
          x={midX - halfGoal}
          y={isTop ? lineY - goalD : lineY}
          width={goalW}
          height={goalD}
          stroke={LINE_COLOR}
          strokeWidth={LINE_WIDTH}
        />
        {/* FIFA composite 6m penalty area: two quarter-circles centered at posts + front segment */}
        <StrokeArc
          x={midX - halfGoal}
          y={lineY}
          radius={arcR}
          startRad={isTop ? Math.PI / 2 : Math.PI}
          endRad={isTop ? Math.PI : Math.PI * 1.5}
        />
        <StrokeArc
          x={midX + halfGoal}
          y={lineY}
          radius={arcR}
          startRad={isTop ? 0 : -Math.PI / 2}
          endRad={isTop ? Math.PI / 2 : 0}
        />
        <Line
          points={[midX - halfGoal, frontY, midX + halfGoal, frontY]}
          stroke={LINE_COLOR}
          strokeWidth={LINE_WIDTH}
        />
        {/* 6m first penalty spot */}
        <Circle
          x={midX}
          y={lineY + dir * spec.penaltySpotMeters * scale}
          radius={Math.max(2.5, 0.16 * scale)}
          fill={LINE_COLOR}
        />
        {/* 10m second penalty mark */}
        <Circle
          x={midX}
          y={lineY + dir * spec.secondPenaltySpotMeters * scale}
          radius={Math.max(2.5, 0.16 * scale)}
          fill={LINE_SUBTLE}
        />
        {/* Corner arcs */}
        <StrokeArc
          x={originX}
          y={lineY}
          radius={Math.max(4, spec.cornerArcRadiusMeters * scale)}
          startRad={isTop ? 0 : -Math.PI / 2}
          endRad={isTop ? Math.PI / 2 : 0}
        />
        <StrokeArc
          x={originX + wPx}
          y={lineY}
          radius={Math.max(4, spec.cornerArcRadiusMeters * scale)}
          startRad={isTop ? Math.PI / 2 : Math.PI}
          endRad={isTop ? Math.PI : Math.PI * 1.5}
        />
      </Group>
    );
  };

  return (
    <Group>
      <Rect
        x={originX}
        y={originY}
        width={wPx}
        height={lPx}
        stroke={LINE_COLOR}
        strokeWidth={LINE_WIDTH}
      />
      {renderEnd(true)}
      {renderEnd(false)}
      <Line
        points={[originX, originY + lPx / 2, originX + wPx, originY + lPx / 2]}
        stroke={LINE_COLOR}
        strokeWidth={LINE_WIDTH}
      />
      <Circle
        x={midX}
        y={originY + lPx / 2}
        radius={spec.centerCircleRadiusMeters * scale}
        stroke={LINE_COLOR}
        strokeWidth={LINE_WIDTH}
      />
      <Circle
        x={midX}
        y={originY + lPx / 2}
        radius={Math.max(2.5, 0.18 * scale)}
        fill={LINE_COLOR}
      />
    </Group>
  );
}

function BasketballMarkings({
  spec,
  tx,
}: {
  spec: BasketballCourtSpec;
  tx: ViewportTransform;
}) {
  const { scale, originX, originY } = tx;
  const wPx = spec.widthMeters * scale;
  const lPx = spec.lengthMeters * scale;
  const midX = originX + wPx / 2;
  const keyW = spec.keyWidthMeters * scale;
  const keyD = spec.keyDepthMeters * scale;
  const ftR = spec.freeThrowRadiusMeters * scale;
  const threeR = spec.threePointRadiusMeters * scale;
  const insetPx = spec.threePointCornerInsetMeters * scale;
  const corner = computeBasketballThreePointCornerY(
    spec.rimFromBaselineMeters,
    spec.threePointRadiusMeters,
    spec.widthMeters / 2,
    spec.threePointCornerInsetMeters
  );
  const halfAngleRad = (corner.halfAngleDeg * Math.PI) / 180;

  const renderEnd = (isTop: boolean) => {
    const baseY = isTop ? originY : originY + lPx;
    const dir = isTop ? 1 : -1;
    const rimY = baseY + dir * spec.rimFromBaselineMeters * scale;
    const boardY = baseY + dir * spec.backboardFromBaselineMeters * scale;
    const cornerY = baseY + dir * corner.cornerY * scale;
    const keyTopY = isTop ? baseY : baseY - keyD;
    const ftCenterY = baseY + dir * keyD;

    const threeStart = isTop ? Math.PI / 2 - halfAngleRad : -Math.PI / 2 - halfAngleRad;
    const threeEnd = isTop ? Math.PI / 2 + halfAngleRad : -Math.PI / 2 + halfAngleRad;

    return (
      <Group key={isTop ? 'bb-top' : 'bb-bot'}>
        {/* Key / paint */}
        <Rect
          x={midX - keyW / 2}
          y={keyTopY}
          width={keyW}
          height={keyD}
          fill="rgba(244, 245, 240, 0.06)"
          stroke={LINE_COLOR}
          strokeWidth={LINE_WIDTH}
        />
        {/* Free-throw semicircle (solid facing midcourt, dashed inside key) */}
        <StrokeArc
          x={midX}
          y={ftCenterY}
          radius={ftR}
          startRad={isTop ? 0 : Math.PI}
          endRad={isTop ? Math.PI : Math.PI * 2}
        />
        <StrokeArc
          x={midX}
          y={ftCenterY}
          radius={ftR}
          startRad={isTop ? Math.PI : 0}
          endRad={isTop ? Math.PI * 2 : Math.PI}
          stroke={LINE_SUBTLE}
          dash={[6, 6]}
        />
        {/* No-charge semicircle */}
        <StrokeArc
          x={midX}
          y={rimY}
          radius={spec.noChargeRadiusMeters * scale}
          startRad={isTop ? 0 : Math.PI}
          endRad={isTop ? Math.PI : Math.PI * 2}
        />
        {/* Straight corner 3pt/2pt lines meeting arc cleanly */}
        <Line
          points={[originX + insetPx, baseY, originX + insetPx, cornerY]}
          stroke={LINE_COLOR}
          strokeWidth={LINE_WIDTH}
        />
        <Line
          points={[originX + wPx - insetPx, baseY, originX + wPx - insetPx, cornerY]}
          stroke={LINE_COLOR}
          strokeWidth={LINE_WIDTH}
        />
        <StrokeArc
          x={midX}
          y={rimY}
          radius={threeR}
          startRad={threeStart}
          endRad={threeEnd}
        />
        {/* Backboard */}
        <Line
          points={[
            midX - (spec.backboardWidthMeters * scale) / 2,
            boardY,
            midX + (spec.backboardWidthMeters * scale) / 2,
            boardY,
          ]}
          stroke={LINE_COLOR}
          strokeWidth={2.5}
        />
        {/* Rim */}
        <Circle
          x={midX}
          y={rimY}
          radius={Math.max(3.5, 0.23 * scale)}
          stroke="#E6AE35"
          strokeWidth={2}
        />
      </Group>
    );
  };

  return (
    <Group>
      <Rect
        x={originX}
        y={originY}
        width={wPx}
        height={lPx}
        stroke={LINE_COLOR}
        strokeWidth={LINE_WIDTH}
      />
      {renderEnd(true)}
      {spec.isHalf ? (
        spec.centerCircleRadiusMeters > 0 && (
          <StrokeArc
            x={midX}
            y={originY + lPx}
            radius={spec.centerCircleRadiusMeters * scale}
            startRad={Math.PI}
            endRad={Math.PI * 2}
          />
        )
      ) : (
        <Group>
          {renderEnd(false)}
          <Line
            points={[originX, originY + lPx / 2, originX + wPx, originY + lPx / 2]}
            stroke={LINE_COLOR}
            strokeWidth={LINE_WIDTH}
          />
          <Circle
            x={midX}
            y={originY + lPx / 2}
            radius={spec.centerCircleRadiusMeters * scale}
            stroke={LINE_COLOR}
            strokeWidth={LINE_WIDTH}
          />
        </Group>
      )}
    </Group>
  );
}

export function PitchLayer({ spec, transform }: PitchLayerProps) {
  const layerRef = useRef<Konva.Layer | null>(null);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer || transform.stageWidth <= 0 || transform.stageHeight <= 0) return;

    layer.clearCache();
    layer.cache({
      x: 0,
      y: 0,
      width: transform.stageWidth,
      height: transform.stageHeight,
      pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
    });
    layer.batchDraw();
  }, [spec, transform]);

  const topLeft = metersToCanvas(-spec.apronMeters, -spec.apronMeters, transform);
  const apronW = (spec.widthMeters + spec.apronMeters * 2) * transform.scale;
  const apronL = (spec.lengthMeters + spec.apronMeters * 2) * transform.scale;

  return (
    <Layer ref={layerRef} listening={false}>
      {/* Compact pitch + run-off apron surface framed cleanly by Obsidian shell */}
      <Rect
        x={topLeft.x}
        y={topLeft.y}
        width={apronW}
        height={apronL}
        cornerRadius={8}
        fill={spec.colorA}
        stroke={spec.reboundWalls ? REBOUND_WALL_COLOR : 'rgba(244, 245, 240, 0.14)'}
        strokeWidth={spec.reboundWalls ? 2.5 : 1}
      />

      {/* Sport-specific parametric markings */}
      {spec.sport === 'football' && <FootballMarkings spec={spec} tx={transform} />}
      {spec.sport === 'futsal' && <FutsalMarkings spec={spec} tx={transform} />}
      {spec.sport === 'basketball' && <BasketballMarkings spec={spec} tx={transform} />}
    </Layer>
  );
}
