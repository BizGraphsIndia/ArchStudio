import { memo } from 'react';
import { BaseEdge, EdgeLabelRenderer, getBezierPath, getSmoothStepPath, getStraightPath } from '@xyflow/react';

const DASH = { solid: undefined, dashed: '8 6', dotted: '2 5', longdash: '16 8' };

function FlowEdge(props) {
  const { id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data = {}, selected, markerEnd, markerStart } = props;
  const s = data.style || {};
  const args = { sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition };
  let path, lx, ly;
  if (s.path === 'straight') [path, lx, ly] = getStraightPath(args);
  else if (s.path === 'step') [path, lx, ly] = getSmoothStepPath({ ...args, borderRadius: 0 });
  else if (s.path === 'smoothstep') [path, lx, ly] = getSmoothStepPath({ ...args, borderRadius: 10 });
  else [path, lx, ly] = getBezierPath(args);

  const color = s.color || '#64748b';
  const seq = data.props?.sequence;
  const label = data.label;
  const sub = [data.props?.transferMode, data.props?.protocol].filter((x) => x && x !== label).join(' · ');
  const showSub = s.showMeta !== false && sub;

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        markerEnd={markerEnd}
        markerStart={markerStart}
        interactionWidth={18}
        style={{
          stroke: selected ? '#2563eb' : color,
          strokeWidth: (Number(s.width) || 2) + (selected ? 1 : 0),
          strokeDasharray: DASH[s.line] || undefined,
        }}
      />
      {(label || seq || showSub) && (
        <EdgeLabelRenderer>
          <div
            className={`af-edge-label nodrag nopan${selected ? ' selected' : ''}`}
            style={{ transform: `translate(-50%, -50%) translate(${lx}px, ${ly}px)`, borderColor: selected ? '#2563eb' : color }}
          >
            {seq ? <span className="af-edge-seq" style={{ background: color }}>{seq}</span> : null}
            <span>
              {label && <span className="af-edge-text">{label}</span>}
              {showSub && <span className="af-edge-sub">{sub}</span>}
            </span>
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

export const edgeTypes = { flow: memo(FlowEdge) };
