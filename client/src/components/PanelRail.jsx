import { ChevronsLeft, ChevronsRight } from 'lucide-react';

/** Slim strip shown when a side panel is collapsed. Click anywhere on it to expand. */
export default function PanelRail({ side, label, icon: Icon, badge, onExpand }) {
  const Chevron = side === 'left' ? ChevronsRight : ChevronsLeft;
  return (
    <button className={`panel-rail ${side}`} onClick={onExpand} title={`Show ${label.toLowerCase()}`}>
      <Chevron size={15} />
      <Icon size={15} />
      <span className="panel-rail-label">{label}</span>
      {badge ? <span className="panel-rail-badge">{badge}</span> : null}
    </button>
  );
}

/** Header row with title + collapse button used at the top of side panels. */
export function PanelHeader({ side, title, onCollapse, children }) {
  const Chevron = side === 'left' ? ChevronsLeft : ChevronsRight;
  return (
    <div className={`panel-header ${side}`}>
      <span className="panel-header-title">{title}</span>
      {children}
      <button className="icon-btn sm" title={`Collapse ${title.toLowerCase()}`} onClick={onCollapse}><Chevron size={15} /></button>
    </div>
  );
}
