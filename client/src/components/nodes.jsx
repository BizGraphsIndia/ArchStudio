import { memo, useRef } from 'react';
import { Handle, Position, NodeResizer } from '@xyflow/react';
import { getElement } from '../catalog/catalog.js';
import { useDiagram } from '../lib/store.js';
import TechIcon from './TechIcon.jsx';

function Handles({ hidden }) {
  const cls = `af-handle${hidden ? ' af-handle-hidden' : ''}`;
  return (
    <>
      <Handle id="t" type="source" position={Position.Top} className={cls} />
      <Handle id="r" type="source" position={Position.Right} className={cls} />
      <Handle id="b" type="source" position={Position.Bottom} className={cls} />
      <Handle id="l" type="source" position={Position.Left} className={cls} />
    </>
  );
}

const Resizer = ({ selected, minWidth = 60, minHeight = 30, keepAspectRatio }) => {
  const commit = useDiagram((s) => s.commit);
  return (
    <NodeResizer
      isVisible={selected}
      minWidth={minWidth}
      minHeight={minHeight}
      keepAspectRatio={keepAspectRatio}
      lineClassName="af-resize-line"
      handleClassName="af-resize-handle"
      onResizeStart={() => commit()}
    />
  );
};

const statusColor = { Planned: '#f59e0b', 'In build': '#3b82f6', Live: '#10b981', 'To be retired': '#ef4444', Existing: '#64748b' };

export const TECH_SIZE = { w: 150, h: 40 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Element card. Icon and text scale with the node size (resize with the handles when selected). */
export const TechNode = memo(function TechNode({ data, selected, width, height }) {
  const el = getElement(data.elementType);
  const st = data.style || {};
  const status = data.props?.status;
  const w = width || TECH_SIZE.w, h = height || TECH_SIZE.h;
  const iconSize = Math.round(clamp(h - 12, 14, Math.min(120, w * 0.45)));
  const labelSize = st.fontSize || +clamp(h * 0.27, 9, 30).toFixed(1);
  const showSub = h >= 36 && w >= 110;
  const iconOnly = w < 70;
  return (
    <div
      className={`af-tech${selected ? ' selected' : ''}${iconOnly ? ' icon-only' : ''}`}
      style={{ width: w, height: h, gap: Math.round(clamp(h * 0.18, 4, 14)), padding: `0 ${Math.round(clamp(h * 0.18, 4, 14))}px 0 ${Math.round(clamp(h * 0.14, 3, 12))}px`, background: st.fill || undefined, borderColor: st.stroke || undefined, color: st.text || undefined }}
      title={`${data.label} (${el.label})`}
    >
      <Resizer selected={selected} minWidth={40} minHeight={26} />
      <TechIcon element={el} size={iconSize} color={st.iconColor} />
      {!iconOnly && (
        <div className="af-tech-body">
          <div className="af-tech-label" style={{ fontSize: labelSize, WebkitLineClamp: showSub ? 1 : 2 }}>{data.label}</div>
          {showSub && (
            <div className="af-tech-sub" style={{ fontSize: +clamp(labelSize * 0.8, 8, 20).toFixed(1) }}>
              {el.label}
              {data.props?.technicalName ? <span className="af-tech-tn"> · {data.props.technicalName}</span> : null}
            </div>
          )}
        </div>
      )}
      {status && <span className="af-status-dot" title={status} style={{ background: statusColor[status] || '#94a3b8' }} />}
      {data.props?.environment && <span className="af-env-tag">{data.props.environment}</span>}
      <Handles />
    </div>
  );
});

function ShapeSvg({ shape, w, h, fill, stroke }) {
  const sw = 2;
  const p = { fill, stroke, strokeWidth: sw, vectorEffect: 'non-scaling-stroke' };
  switch (shape) {
    case 'diamond': return <polygon points={`${w / 2},1 ${w - 1},${h / 2} ${w / 2},${h - 1} 1,${h / 2}`} {...p} />;
    case 'circle': return <ellipse cx={w / 2} cy={h / 2} rx={w / 2 - 1} ry={h / 2 - 1} {...p} />;
    case 'pill': return <rect x={1} y={1} width={w - 2} height={h - 2} rx={Math.min(h, w) / 2 - 1} {...p} />;
    case 'parallelogram': return <polygon points={`${w * 0.15},1 ${w - 1},1 ${w * 0.85},${h - 1} 1,${h - 1}`} {...p} />;
    case 'trapezoid': return <polygon points={`1,1 ${w - 1},1 ${w * 0.85},${h - 1} ${w * 0.15},${h - 1}`} {...p} />;
    case 'document': return <path d={`M1,1 H${w - 1} V${h * 0.82} Q${w * 0.75},${h * 0.62} ${w / 2},${h * 0.82} T1,${h * 0.82} Z`} {...p} />;
    case 'cylinder': {
      const ry = Math.min(12, h * 0.15);
      return (
        <g>
          <path d={`M1,${ry} V${h - ry} A${w / 2 - 1},${ry} 0 0 0 ${w - 1},${h - ry} V${ry}`} {...p} />
          <ellipse cx={w / 2} cy={ry} rx={w / 2 - 1} ry={ry - 1} {...p} />
        </g>
      );
    }
    case 'subprocess':
      return (
        <g>
          <rect x={1} y={1} width={w - 2} height={h - 2} rx={8} {...p} />
          <line x1={12} y1={1} x2={12} y2={h - 1} stroke={stroke} strokeWidth={sw} />
          <line x1={w - 12} y1={1} x2={w - 12} y2={h - 1} stroke={stroke} strokeWidth={sw} />
        </g>
      );
    default: return <rect x={1} y={1} width={w - 2} height={h - 2} rx={8} {...p} />;
  }
}

export const ShapeNode = memo(function ShapeNode({ data, selected, width, height }) {
  const el = getElement(data.elementType);
  const st = data.style || {};
  const w = width || 160, h = height || 70;
  return (
    <div className={`af-shape${selected ? ' selected' : ''}`} style={{ width: w, height: h }}>
      <Resizer selected={selected} keepAspectRatio={el.shape === 'circle'} />
      <svg width={w} height={h} className="af-shape-svg">
        <ShapeSvg shape={el.shape} w={w} h={h} fill={st.fill || el.fill || '#ffffff'} stroke={st.stroke || el.stroke || '#475569'} />
      </svg>
      <div className="af-shape-label" style={{ color: st.text || undefined, fontSize: st.fontSize || undefined, padding: el.shape === 'diamond' ? '0 22%' : '0 12px' }}>
        {data.label}
      </div>
      <Handles />
    </div>
  );
});

export const MindNode = memo(function MindNode({ id, data, selected, width, height }) {
  const el = getElement(data.elementType);
  const st = data.style || {};
  const addMindChild = useDiagram((s) => s.addMindChild);
  const lvl = el.level ?? 1;
  return (
    <div
      className={`af-mind lvl-${lvl}${selected ? ' selected' : ''}`}
      style={{ width, height, background: st.fill || el.fill, color: st.text || el.text || undefined, borderColor: st.stroke || undefined, fontSize: st.fontSize || undefined }}
    >
      <Resizer selected={selected} minWidth={50} minHeight={24} />
      {data.label}
      {selected && (
        <button className="af-mind-add nodrag" title="Add child topic (Tab)" onClick={(e) => { e.stopPropagation(); addMindChild(id); }}>+</button>
      )}
      <Handles hidden />
    </div>
  );
});

export const GroupNode = memo(function GroupNode({ data, selected, width, height }) {
  const st = data.style || {};
  const c = st.stroke || '#64748b';
  return (
    <div
      className={`af-group${selected ? ' selected' : ''}`}
      style={{ width: width || 420, height: height || 280, borderColor: c, background: st.fill || 'rgba(148,163,184,0.06)' }}
    >
      <Resizer selected={selected} minWidth={120} minHeight={80} />
      <div className="af-group-title" style={{ background: c, color: st.text || '#fff' }}>
        {data.label}
        {data.props?.boundaryType ? <span className="af-group-kind"> · {data.props.boundaryType}</span> : null}
      </div>
      <Handles hidden />
    </div>
  );
});

export const NoteNode = memo(function NoteNode({ data, selected, width, height }) {
  const st = data.style || {};
  return (
    <div className={`af-note${selected ? ' selected' : ''}`} style={{ width: width || 200, height: height || 120, background: st.fill || '#fef9c3', color: st.text || undefined }}>
      <Resizer selected={selected} minWidth={100} minHeight={60} />
      <div className="af-note-title">{data.label}</div>
      <div className="af-note-text">{data.description}</div>
      <Handles hidden />
    </div>
  );
});

export const TextNode = memo(function TextNode({ data, selected }) {
  const st = data.style || {};
  const ref = useRef(null);
  return (
    <div ref={ref} className={`af-text${selected ? ' selected' : ''}`} style={{ color: st.text || undefined, fontSize: st.fontSize || 18, fontWeight: st.bold ? 700 : 500 }}>
      {data.label}
      <Handles hidden />
    </div>
  );
});

export const nodeTypes = { tech: TechNode, shape: ShapeNode, mind: MindNode, group: GroupNode, note: NoteNode, text: TextNode };
