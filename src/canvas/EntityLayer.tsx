import { Arrow, Circle, Group, Layer, Line, Rect, RegularPolygon, Shape, Text } from 'react-konva';
import type Konva from 'konva';
import type { OnionSkinLayer } from '../choreography/interpolation';
import { canvasToMeters, metersToCanvas, type ViewportTransform } from '../geometry/pitches';
import type { BallState, DeliveryZone, PlayerToken, TacticalVector, ToolId } from '../types/play';
import { sampleWavyPath } from './quickShape';

export interface ActiveDragLoupe {
  screenX: number;
  screenY: number;
  meterX: number;
  meterY: number;
  label: string;
  shape: 'circle' | 'square' | 'ball' | 'cursor';
  color: string;
}

interface EntityLayerProps {
  entities: PlayerToken[];
  ball: BallState;
  vectors: TacticalVector[];
  zones: DeliveryZone[];
  onionSkins?: OnionSkinLayer[];
  transform: ViewportTransform;
  activeTool: ToolId;
  selectedId: string | null;
  drawingPreviewPx: number[] | null;
  drawingSnapped: boolean;
  onSelect: (id: string | null, kind: 'entity' | 'vector' | 'zone' | null) => void;
  onInspect: (id: string, kind: 'entity' | 'vector' | 'zone') => void;
  onPausePlayback: () => void;
  onMoveEntity: (id: string, xMeters: number, yMeters: number) => void;
  onMoveBall: (xMeters: number, yMeters: number) => void;
  onMoveZone: (id: string, xMeters: number, yMeters: number) => void;
  onLoupeUpdate: (loupe: ActiveDragLoupe | null) => void;
}

function vectorColor(kind: TacticalVector['kind']): string {
  if (kind === 'pass') return '#5BC0DE';
  if (kind === 'screen' || kind === 'rebound') return '#E6AE35';
  return '#F4F5F0';
}

function renderArrowHeadPoints(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  size = 10
): number[] {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  return [
    x2,
    y2,
    x2 - size * Math.cos(angle - Math.PI / 6),
    y2 - size * Math.sin(angle - Math.PI / 6),
    x2 - size * Math.cos(angle + Math.PI / 6),
    y2 - size * Math.sin(angle + Math.PI / 6),
  ];
}

function TacticalVectorShape({
  vector,
  tx,
  isSelected,
  onSelect,
  onInspect,
}: {
  vector: TacticalVector;
  tx: ViewportTransform;
  isSelected: boolean;
  onSelect: () => void;
  onInspect: () => void;
}) {
  const pxPts: number[] = [];
  for (let i = 0; i < vector.points.length; i += 2) {
    const p = metersToCanvas(vector.points[i], vector.points[i + 1], tx);
    pxPts.push(p.x, p.y);
  }
  if (pxPts.length < 4) return null;

  const color = isSelected ? '#B8DF3E' : vectorColor(vector.kind);
  const strokeWidth = isSelected ? 3.5 : 2.5;

  if (vector.kind === 'screen') {
    const x1 = pxPts[0];
    const y1 = pxPts[1];
    const x2 = pxPts[pxPts.length - 2];
    const y2 = pxPts[pxPts.length - 1];
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const nx = -Math.sin(angle) * 9;
    const ny = Math.cos(angle) * 9;
    return (
      <Group onClick={onSelect} onTap={onSelect} onDblClick={onInspect} onDblTap={onInspect}>
        <Line
          points={[x1, y1, x2, y2]}
          stroke={color}
          strokeWidth={strokeWidth}
          lineCap="round"
          hitStrokeWidth={28}
        />
        <Line
          points={[x2 - nx, y2 - ny, x2 + nx, y2 + ny]}
          stroke={color}
          strokeWidth={3.5}
          lineCap="round"
          hitStrokeWidth={28}
        />
      </Group>
    );
  }

  if (vector.kind === 'dribble') {
    const start = { x: pxPts[0], y: pxPts[1] };
    const end = { x: pxPts[pxPts.length - 2], y: pxPts[pxPts.length - 1] };
    const wavy = sampleWavyPath(start, end, 4.5, 16);
    const tx0 = wavy[wavy.length - 4] ?? start.x;
    const ty0 = wavy[wavy.length - 3] ?? start.y;
    return (
      <Group onClick={onSelect} onTap={onSelect} onDblClick={onInspect} onDblTap={onInspect}>
        <Line
          points={wavy}
          stroke={color}
          strokeWidth={strokeWidth}
          lineCap="round"
          lineJoin="round"
          hitStrokeWidth={28}
        />
        <Line
          points={renderArrowHeadPoints(tx0, ty0, end.x, end.y, 9)}
          closed
          fill={color}
          stroke={color}
          strokeWidth={1}
        />
      </Group>
    );
  }

  if (vector.kind === 'rebound' && pxPts.length >= 6) {
    const bx = pxPts[2];
    const by = pxPts[3];
    const x2 = pxPts[pxPts.length - 2];
    const y2 = pxPts[pxPts.length - 1];
    return (
      <Group onClick={onSelect} onTap={onSelect} onDblClick={onInspect} onDblTap={onInspect}>
        <Line
          points={pxPts}
          stroke={color}
          strokeWidth={strokeWidth}
          lineCap="round"
          lineJoin="round"
          hitStrokeWidth={28}
        />
        <RegularPolygon
          x={bx}
          y={by}
          sides={4}
          radius={5.5}
          fill="#E6AE35"
          stroke="#0E1114"
          strokeWidth={1.5}
        />
        <Line
          points={renderArrowHeadPoints(bx, by, x2, y2, 10)}
          closed
          fill={color}
          stroke={color}
          strokeWidth={1}
        />
      </Group>
    );
  }

  if (vector.curved && pxPts.length >= 6) {
    const [x0, y0, cx, cy, x1, y1] = pxPts;
    const dash = vector.kind === 'run' ? [7, 5] : undefined;
    return (
      <Group onClick={onSelect} onTap={onSelect} onDblClick={onInspect} onDblTap={onInspect}>
        <Shape
          stroke={color}
          strokeWidth={strokeWidth}
          dash={dash}
          hitStrokeWidth={28}
          lineCap="round"
          sceneFunc={(ctx, shape) => {
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.quadraticCurveTo(cx, cy, x1, y1);
            ctx.strokeShape(shape);
          }}
        />
        <Line
          points={renderArrowHeadPoints(cx, cy, x1, y1, 10)}
          closed
          fill={color}
          stroke={color}
          strokeWidth={1}
        />
      </Group>
    );
  }

  return (
    <Arrow
      points={pxPts}
      stroke={color}
      fill={color}
      strokeWidth={strokeWidth}
      dash={vector.kind === 'run' ? [7, 5] : undefined}
      pointerLength={10}
      pointerWidth={8}
      hitStrokeWidth={28}
      lineCap="round"
      onClick={onSelect}
      onTap={onSelect}
      onDblClick={onInspect}
      onDblTap={onInspect}
    />
  );
}

function DeliveryZoneShape({
  zone,
  tx,
  isSelected,
  draggable,
  onSelect,
  onInspect,
  onDragStart,
  onMoveZone,
}: {
  zone: DeliveryZone;
  tx: ViewportTransform;
  isSelected: boolean;
  draggable: boolean;
  onSelect: () => void;
  onInspect: () => void;
  onDragStart: () => void;
  onMoveZone: (xMeters: number, yMeters: number) => void;
}) {
  const stroke = isSelected ? '#B8DF3E' : '#E6AE35';
  const fill = isSelected ? 'rgba(184, 223, 62, 0.22)' : 'rgba(230, 174, 53, 0.20)';

  if (zone.shape === 'circle' && zone.points.length >= 2) {
    const center = metersToCanvas(zone.points[0], zone.points[1], tx);
    const radiusPx = Math.max(16, (zone.radius ?? 3.2) * tx.scale);
    return (
      <Group
        x={center.x}
        y={center.y}
        draggable={draggable}
        onClick={onSelect}
        onTap={onSelect}
        onDblClick={onInspect}
        onDblTap={onInspect}
        onDragStart={() => {
          onSelect();
          onDragStart();
        }}
        onDragEnd={(e) => {
          const next = canvasToMeters(e.target.x(), e.target.y(), tx);
          onMoveZone(next.x, next.y);
        }}
      >
        <Circle
          radius={radiusPx}
          fill={fill}
          stroke={stroke}
          strokeWidth={1.75}
          dash={[6, 4]}
        />
        {zone.label && (
          <Text
            x={-24}
            y={-6}
            width={48}
            align="center"
            text={zone.label}
            fontFamily="JetBrains Mono"
            fontSize={10}
            fontStyle="600"
            fill="#E6AE35"
            listening={false}
          />
        )}
      </Group>
    );
  }

  const pxPts: number[] = [];
  for (let i = 0; i < zone.points.length; i += 2) {
    const pt = metersToCanvas(zone.points[i], zone.points[i + 1], tx);
    pxPts.push(pt.x, pt.y);
  }
  if (pxPts.length < 6) return null;

  return (
    <Line
      points={pxPts}
      closed
      fill={fill}
      stroke={stroke}
      strokeWidth={1.75}
      dash={[6, 4]}
      onClick={onSelect}
      onTap={onSelect}
      onDblClick={onInspect}
      onDblTap={onInspect}
    />
  );
}

function isTouchEvent(e: Konva.KonvaEventObject<DragEvent>): boolean {
  const evt = e.evt as PointerEvent | TouchEvent | MouseEvent | undefined;
  if (!evt) return false;
  if ('pointerType' in evt) return evt.pointerType === 'touch';
  return 'touches' in evt;
}

export function EntityLayer({
  entities,
  ball,
  vectors,
  zones,
  onionSkins = [],
  transform,
  activeTool,
  selectedId,
  drawingPreviewPx,
  drawingSnapped,
  onSelect,
  onInspect,
  onPausePlayback,
  onMoveEntity,
  onMoveBall,
  onMoveZone,
  onLoupeUpdate,
}: EntityLayerProps) {
  const isMoveMode = activeTool === 'move';
  const ballPx = metersToCanvas(ball.x, ball.y, transform);

  const emitLoupe = (
    e: Konva.KonvaEventObject<DragEvent>,
    px: number,
    py: number,
    label: string,
    shape: ActiveDragLoupe['shape'],
    color: string
  ) => {
    if (!isTouchEvent(e)) {
      onLoupeUpdate(null);
      return;
    }
    const meters = canvasToMeters(px, py, transform);
    const stage = e.target.getStage();
    const scaleX = stage ? stage.scaleX() : 1;
    const scaleY = stage ? stage.scaleY() : 1;
    const offsetX = stage ? stage.x() : 0;
    const offsetY = stage ? stage.y() : 0;
    onLoupeUpdate({
      screenX: px * scaleX + offsetX,
      screenY: py * scaleY + offsetY,
      meterX: meters.x,
      meterY: meters.y,
      label,
      shape,
      color,
    });
  };

  const tokenR = Math.max(9.5, Math.min(14.5, transform.scale * 1.9));
  const tokenFont = Math.max(8.5, Math.min(11.5, tokenR * 0.82));

  return (
    <Layer>
      {/* Translucent Onion-Skin Keyframes (depth 2 at 0.16, depth 1 at 0.38 with dotted trails) */}
      {onionSkins.map((layer) => {
        const ghostBall = metersToCanvas(layer.ball.x, layer.ball.y, transform);
        return (
          <Group key={`onion-${layer.depth}`} opacity={layer.opacity} listening={false}>
            {/* Dotted motion trails from previous keyframe to active keyframe */}
            {layer.trails.map((trail) => {
              const from = metersToCanvas(trail.fromX, trail.fromY, transform);
              const to = metersToCanvas(trail.toX, trail.toY, transform);
              const stroke =
                trail.team === 'away' ? '#E85D4A' : trail.team === 'ball' ? '#E6AE35' : '#F4F5F0';
              return (
                <Line
                  key={trail.id}
                  points={[from.x, from.y, to.x, to.y]}
                  stroke={stroke}
                  strokeWidth={1.75}
                  dash={[4, 4]}
                />
              );
            })}

            {/* Translucent shape-accurate player onion skins */}
            {layer.entities.map((e) => {
              const pos = metersToCanvas(e.x, e.y, transform);
              const isHome = e.team === 'home';
              const stroke = isHome ? '#F4F5F0' : '#E85D4A';
              const fill = isHome ? 'rgba(244, 245, 240, 0.35)' : 'rgba(232, 93, 74, 0.35)';
              return (
                <Group key={`onion-${layer.depth}-${e.id}`} x={pos.x} y={pos.y}>
                  {isHome ? (
                    <Circle
                      radius={tokenR}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={1.5}
                      dash={[3, 2]}
                    />
                  ) : (
                    <Rect
                      x={-tokenR}
                      y={-tokenR}
                      width={tokenR * 2}
                      height={tokenR * 2}
                      cornerRadius={Math.max(4, tokenR * 0.42)}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={1.5}
                      dash={[3, 2]}
                    />
                  )}
                  <Text
                    x={-tokenR}
                    y={-tokenFont * 0.52}
                    width={tokenR * 2}
                    align="center"
                    text={e.number}
                    fontFamily="JetBrains Mono"
                    fontSize={tokenFont}
                    fontStyle="600"
                    fill="#F4F5F0"
                  />
                </Group>
              );
            })}

            {/* Translucent ball onion skin */}
            <Circle
              x={ghostBall.x}
              y={ghostBall.y}
              radius={7}
              fill="rgba(230, 174, 53, 0.4)"
              stroke="#E6AE35"
              strokeWidth={1.5}
              dash={[3, 2]}
            />
          </Group>
        );
      })}

      {/* Target Delivery Zones */}
      {zones.map((zone) => (
        <DeliveryZoneShape
          key={zone.id}
          zone={zone}
          tx={transform}
          isSelected={selectedId === zone.id}
          draggable={isMoveMode}
          onSelect={() => {
            if (isMoveMode) onSelect(zone.id, 'zone');
          }}
          onInspect={() => {
            if (isMoveMode) onInspect(zone.id, 'zone');
          }}
          onDragStart={onPausePlayback}
          onMoveZone={(x, y) => onMoveZone(zone.id, x, y)}
        />
      ))}

      {/* UEFA Tactical Vectors */}
      {vectors.map((vector) => (
        <TacticalVectorShape
          key={vector.id}
          vector={vector}
          tx={transform}
          isSelected={selectedId === vector.id}
          onSelect={() => {
            if (isMoveMode) onSelect(vector.id, 'vector');
          }}
          onInspect={() => {
            if (isMoveMode) onInspect(vector.id, 'vector');
          }}
        />
      ))}

      {/* Player Tokens — Redundant encoding: Home Chalk circles vs Opposition Coral rounded squares */}
      {entities.map((entity) => {
        const pos = metersToCanvas(entity.x, entity.y, transform);
        const isHome = entity.team === 'home';
        const isSelected = selectedId === entity.id;
        const r = Math.max(9.5, Math.min(14.5, transform.scale * 1.9));
        const fontSize = Math.max(8.5, Math.min(11.5, r * 0.82));
        const ringR = r + 4;
        const trimmedName = entity.name?.trim() ?? '';
        const displayTag = trimmedName || entity.role?.trim() || '';
        const tagFontSize = trimmedName ? 9.5 : 8.5;
        const tagWidth = Math.max(36, Math.min(72, displayTag.length * 6.8 + 10));
        const hasInstruction = Boolean(entity.instruction?.trim());

        return (
          <Group
            key={entity.id}
            x={pos.x}
            y={pos.y}
            draggable={isMoveMode}
            onClick={() => {
              if (isMoveMode) onSelect(entity.id, 'entity');
            }}
            onTap={() => {
              if (isMoveMode) onSelect(entity.id, 'entity');
            }}
            onDblClick={() => {
              if (isMoveMode) onInspect(entity.id, 'entity');
            }}
            onDblTap={() => {
              if (isMoveMode) onInspect(entity.id, 'entity');
            }}
            onDragStart={(e) => {
              onPausePlayback();
              onSelect(entity.id, 'entity');
              emitLoupe(
                e,
                e.target.x(),
                e.target.y(),
                entity.number,
                isHome ? 'circle' : 'square',
                isHome ? '#F4F5F0' : '#E85D4A'
              );
            }}
            onDragMove={(e) => {
              emitLoupe(
                e,
                e.target.x(),
                e.target.y(),
                entity.number,
                isHome ? 'circle' : 'square',
                isHome ? '#F4F5F0' : '#E85D4A'
              );
            }}
            onDragEnd={(e) => {
              onLoupeUpdate(null);
              const next = canvasToMeters(e.target.x(), e.target.y(), transform);
              onMoveEntity(entity.id, next.x, next.y);
            }}
          >
            {/* 48×48px invisible touch hit area (24px radius) */}
            <Circle radius={24} fill="rgba(0,0,0,0)" />

            {/* Crisp Signal Volt selection ring (no neon glow) */}
            {isSelected &&
              (isHome ? (
                <Circle radius={ringR} stroke="#B8DF3E" strokeWidth={2.5} listening={false} />
              ) : (
                <Rect
                  x={-ringR}
                  y={-ringR}
                  width={ringR * 2}
                  height={ringR * 2}
                  cornerRadius={7}
                  stroke="#B8DF3E"
                  strokeWidth={2.5}
                  listening={false}
                />
              ))}

            {isHome ? (
              <Circle
                radius={r}
                fill="#F4F5F0"
                stroke="#0E1114"
                strokeWidth={1.75}
                listening={false}
              />
            ) : (
              <Rect
                x={-r}
                y={-r}
                width={r * 2}
                height={r * 2}
                cornerRadius={Math.max(4, r * 0.42)}
                fill="#E85D4A"
                stroke="#0E1114"
                strokeWidth={1.75}
                listening={false}
              />
            )}

            <Text
              x={-r}
              y={-fontSize * 0.52}
              width={r * 2}
              align="center"
              text={entity.number}
              fontFamily="JetBrains Mono"
              fontSize={fontSize}
              fontStyle="600"
              fill="#0E1114"
              listening={false}
            />

            {/* Small indicator dot when player has an individual instruction */}
            {hasInstruction && (
              <Circle
                x={r * 0.85}
                y={-r * 0.85}
                radius={4}
                fill="#B8DF3E"
                stroke="#0E1114"
                strokeWidth={1.25}
                listening={false}
              />
            )}

            {/* Always-visible compact name/role label pill on both mobile and desktop */}
            {displayTag && (
              <Group y={r + 2.5} listening={false}>
                {trimmedName && (
                  <Rect
                    x={-tagWidth / 2}
                    y={0}
                    width={tagWidth}
                    height={13}
                    cornerRadius={4}
                    fill="rgba(14, 17, 20, 0.84)"
                  />
                )}
                <Text
                  x={-tagWidth / 2}
                  y={trimmedName ? 1.5 : 0}
                  width={tagWidth}
                  align="center"
                  text={displayTag}
                  fontFamily="JetBrains Mono"
                  fontSize={tagFontSize}
                  fontStyle="600"
                  fill={trimmedName ? '#F4F5F0' : 'rgba(244, 245, 240, 0.92)'}
                  wrap="none"
                  ellipsis
                />
              </Group>
            )}
          </Group>
        );
      })}

      {/* Ball Amber Token */}
      <Group
        x={ballPx.x}
        y={ballPx.y}
        draggable={isMoveMode}
        onDragStart={(e) => {
          onPausePlayback();
          emitLoupe(e, e.target.x(), e.target.y(), 'B', 'ball', '#E6AE35');
        }}
        onDragMove={(e) => {
          emitLoupe(e, e.target.x(), e.target.y(), 'B', 'ball', '#E6AE35');
        }}
        onDragEnd={(e) => {
          onLoupeUpdate(null);
          const next = canvasToMeters(e.target.x(), e.target.y(), transform);
          onMoveBall(next.x, next.y);
        }}
      >
        <Circle radius={24} fill="rgba(0,0,0,0)" />
        <Circle radius={8} fill="#E6AE35" stroke="#0E1114" strokeWidth={2} listening={false} />
        <Circle radius={2.2} fill="#0E1114" listening={false} />
      </Group>

      {/* Active Freehand / QuickShape Drawing Preview */}
      {drawingPreviewPx && drawingPreviewPx.length >= 4 && (
        <Line
          points={drawingPreviewPx}
          stroke={drawingSnapped ? '#B8DF3E' : '#F4F5F0'}
          strokeWidth={drawingSnapped ? 3 : 2.2}
          lineCap="round"
          lineJoin="round"
          listening={false}
        />
      )}
    </Layer>
  );
}
