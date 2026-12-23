import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Route, Routes, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Activity, AlertCircle, ArrowDown, ArrowRight, Bell, BriefcaseBusiness, CalendarDays,
  Check, ChevronDown, CirclePlus, Clock3, FileBarChart, Flag, Grid2X2,
  LayoutDashboard, ListChecks, LockKeyhole, LogOut, Menu, PanelLeftClose,
  PanelLeftOpen, Search, Settings,
  ShieldCheck, Ticket, UserPlus, UsersRound, X
} from 'lucide-react';
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';
import { api } from './api.js';
import { MasterSettings } from './MasterSettings.jsx';

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/tickets', label: 'Help Ticket Management', icon: Ticket },
  { to: '/new-ticket', label: 'Raise New Ticket', icon: CirclePlus },
  { to: '/assigned', label: 'My Assigned Tickets', icon: ListChecks },
  { to: '/projects', label: 'Project-wise Tickets', icon: BriefcaseBusiness },
  { to: '/performance', label: 'Employee Performance', icon: UsersRound },
  { to: '/departments', label: 'Department-wise Reports', icon: FileBarChart },
  { to: '/analytics', label: 'Ticket Analytics', icon: Activity }
];
const adminLinks = [
  { to: '/settings', label: 'Master Settings', icon: Settings },
  { to: '/users', label: 'User Management', icon: UsersRound },
  { to: '/audit', label: 'Audit Logs', icon: ShieldCheck }
];
const roles = ['Administrator', 'Management', 'PC Accountable', 'Assigned Employee', 'Ticket Creator'];
const roleStatusOptions = {
  Administrator: ['Draft', 'Open', 'Assigned', 'In Progress', 'On Hold', 'Pending Information', 'Resolved', 'Closed', 'Reopened', 'Cancelled'],
  'PC Accountable': ['Assigned', 'In Progress', 'On Hold', 'Pending Information', 'Reopened'],
  'Assigned Employee': ['In Progress', 'On Hold', 'Pending Information', 'Resolved']
};
const allowedStatusTransitions = {
  Draft: ['Open', 'Cancelled'],
  Open: ['Assigned', 'Cancelled'],
  Assigned: ['In Progress', 'On Hold', 'Pending Information', 'Cancelled'],
  'In Progress': ['On Hold', 'Pending Information', 'Resolved'],
  'On Hold': ['In Progress'],
  'Pending Information': ['In Progress'],
  Resolved: ['Reopened', 'Closed'],
  Closed: ['Reopened'],
  Reopened: ['Assigned', 'In Progress', 'On Hold', 'Pending Information'],
  Cancelled: []
};
const roleLinks = {
  Administrator: [...links, ...adminLinks],
  Management: links.filter(({ to }) => ['/', '/tickets', '/projects', '/performance', '/departments', '/analytics'].includes(to)),
  'PC Accountable': links.filter(({ to }) => ['/', '/tickets', '/new-ticket', '/projects', '/analytics'].includes(to)),
  'Assigned Employee': links.filter(({ to }) => ['/', '/tickets', '/assigned'].includes(to)),
  'Ticket Creator': links.filter(({ to }) => ['/', '/tickets', '/new-ticket'].includes(to))
};
const chartColors = ['#183f7a', '#2865a2', '#3f83bb', '#5a9fcf', '#7db9dd', '#a8d1e9'];
const statusColor = {
  'In Progress': 'blue',
  Open: 'orange',
  Assigned: 'orange',
  Overdue: 'red',
  Resolved: 'green',
  Closed: 'green',
  'On Hold': 'slate',
  Reopened: 'orange'
};

function IconNav({ items, closeMenu }) {
  return items.map(({ to, label, icon: Icon, end }) => (
    <NavLink key={to} to={to} end={end} onClick={closeMenu} title={label} aria-label={label} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
      <Icon size={18} strokeWidth={2.2} />
      <span>{label}</span>
    </NavLink>
  ));
}

function Sidebar({ open, collapsed, closeMenu, user }) {
  const visibleLinks = roleLinks[user.role] || [];
  const mainLinks = visibleLinks.filter(({ to }) => !adminLinks.some((item) => item.to === to));
  const visibleAdminLinks = visibleLinks.filter(({ to }) => adminLinks.some((item) => item.to === to));
  return (
    <>
      {open && <button className="mobile-backdrop" onClick={closeMenu} aria-label="Close navigation" />}
      <aside className={`sidebar${open ? ' sidebar-open' : ''}${collapsed ? ' sidebar-collapsed' : ''}`}>
        <div className="brand">
          <img src="/vishal-technopower-logo.png" alt="Vishal Technopower — Engineering Your Electrical Needs" />
          <span className="brand-mark">VT</span>
        </div>
        <nav className="nav-section"><IconNav items={mainLinks} closeMenu={closeMenu} /></nav>
        {visibleAdminLinks.length > 0 && <><div className="nav-divider" /><nav className="nav-section"><IconNav items={visibleAdminLinks} closeMenu={closeMenu} /></nav></>}
      </aside>
    </>
  );
}

function Header({
  search, setSearch, onMenu, onToggleSidebar, sidebarCollapsed, user, onLogout,
  notifications, unreadNotificationCount, notificationOpen, onToggleNotifications,
  onSelectNotification, notificationError, assignmentToast, onDismissAssignmentToast
}) {
  const now = new Date();
  const date = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const time = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  return (
    <header className="topbar">
      <button className="icon-button sidebar-toggle" onClick={onToggleSidebar}
        aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
        {sidebarCollapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
      </button>
      <button className="icon-button mobile-menu" onClick={onMenu} aria-label="Open navigation"><Menu size={21} /></button>
      <label className="global-search">
        <Search size={17} />
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by Ticket No., Project or Employee..." />
        {search && <button onClick={() => setSearch('')} aria-label="Clear search"><X size={15} /></button>}
      </label>
      <div className="notification-wrap">
        <button className="icon-button notification-button" onClick={onToggleNotifications}
          aria-label={`Notifications${unreadNotificationCount ? `, ${unreadNotificationCount} unread` : ''}`}
          aria-expanded={notificationOpen}>
          <Bell size={20} />
          {unreadNotificationCount > 0 && <span className="notification-count">{unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}</span>}
        </button>
        {notificationOpen && <section className="notification-panel" aria-label="Notifications">
          <div className="notification-panel-heading"><b>Notifications</b><span>{unreadNotificationCount} unread</span></div>
          {notificationError && <p className="notification-error">{notificationError}</p>}
          {notifications.length === 0
            ? <p className="notification-empty">No notifications yet.</p>
            : <div className="notification-list">{notifications.map((item) => (
              <button key={item.id} className={`notification-item${item.readAt ? '' : ' notification-unread'}`}
                onClick={() => onSelectNotification(item)}>
                <span className="notification-item-copy">
                  <b>{item.title}</b><span>{item.message}</span>
                  <time>{new Date(item.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</time>
                </span>
                {!item.readAt && <i aria-label="Unread" />}
              </button>
            ))}</div>}
        </section>}
      </div>
      {assignmentToast && <div className="assignment-toast" role="status" aria-live="polite">
        <button className="assignment-toast-message" onClick={() => onSelectNotification(assignmentToast)}>
          <b>{assignmentToast.title}</b><span>{assignmentToast.message}</span>
        </button>
        <button className="assignment-toast-dismiss" onClick={onDismissAssignmentToast} aria-label="Dismiss notification"><X size={16} /></button>
      </div>}
      <div className="top-date"><CalendarDays size={18} /><span><b>{date}</b><small>{time}</small></span></div>
      <button className="profile-button" onClick={onLogout} title={`Sign out ${user.displayName}`}>
        <span className="avatar">{user.displayName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>
        <span className="profile-name">{user.displayName}</span><LogOut size={15} />
      </button>
    </header>
  );
}

function PageHeading({ icon: Icon, title, description, action }) {
  return (
    <div className="page-heading">
      <div className="heading-icon"><Icon size={20} /></div>
      <div><h1>{title}</h1>{description && <p>{description}</p>}</div>
      {action && <div className="heading-action">{action}</div>}
    </div>
  );
}

function MetricCard({ label, value, note, icon: Icon, color, onClick }) {
  return (
    <button className={`metric-card metric-${color}`} onClick={onClick}>
      <span className="metric-icon"><Icon size={20} fill="currentColor" /></span>
      <span className="metric-copy"><b>{value}</b><span>{label}</span><small>{note}</small></span>
      <ArrowRight className="metric-arrow" size={16} />
    </button>
  );
}

function Panel({ title, icon: Icon, children, className = '', action }) {
  return (
    <section className={`panel ${className}`}>
      <div className="panel-heading"><div><Icon size={16} /><h2>{title}</h2></div>{action}</div>
      <div className="panel-body">{children}</div>
    </section>
  );
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return <div className="chart-tooltip"><strong>{label || payload[0].name}</strong><span>{payload[0].value} tickets</span></div>;
}

function MultiMetricTooltip({ active, payload, label, percentKeys = [] }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip multi-metric-tooltip">
      <strong>{label}</strong>
      {payload.map((item) => {
        const isPercent = percentKeys.includes(item.dataKey);
        const value = isPercent && !item.payload.resolved
          ? 'No resolved tickets'
          : `${item.value}${isPercent ? '%' : ' tickets'}`;
        return <span key={item.dataKey}><i style={{ background: item.color }} />{item.name}: {value}</span>;
      })}
    </div>
  );
}

function DonutChart({ data, total, onSelect, colorMap }) {
  return (
    <div className="donut-layout">
      <div className="donut-chart">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="count" nameKey="name" innerRadius="63%" outerRadius="91%" paddingAngle={2} stroke="none"
              onClick={(entry) => onSelect(entry.name)}>
              {data.map((entry, index) => <Cell key={entry.name} fill={colorMap?.[entry.name] || chartColors[index % chartColors.length]} cursor="pointer" />)}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-total"><b>{total}</b><span>Total</span></div>
      </div>
      <div className="legend">
        {data.map((entry, index) => (
          <button key={entry.name} onClick={() => onSelect(entry.name)} className="legend-row">
            <i style={{ background: colorMap?.[entry.name] || chartColors[index % chartColors.length] }} />
            <span>{entry.name}</span><b>{entry.count}</b>
          </button>
        ))}
        {!data.length && <span className="muted">No ticket data</span>}
      </div>
    </div>
  );
}

function RankChart({ data, onSelect }) {
  if (!data.length) return <div className="empty-chart">No ticket data for this filter.</div>;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data.slice(0, 6)} margin={{ top: 4, right: 16, left: 0, bottom: 0 }} layout="vertical">
        <CartesianGrid stroke="#e8eef5" horizontal={false} />
        <XAxis type="number" allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
        <YAxis dataKey="name" type="category" width={130} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#18365e' }} />
        <Tooltip content={<ChartTooltip />} />
        <Bar dataKey="count" radius={[0, 5, 5, 0]} maxBarSize={26} onClick={(entry) => onSelect(entry.name)}>
          {data.slice(0, 6).map((entry, index) => <Cell key={entry.name} fill={chartColors[index % chartColors.length]} cursor="pointer" />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function TrendChart({ data, color }) {
  if (!data.length) return <div className="empty-chart">No ticket data for this filter.</div>;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 12, right: 5, left: -20, bottom: 0 }}>
        <CartesianGrid stroke="#e8eef5" vertical={false} />
        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#18365e' }} />
        <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
        <Tooltip content={<ChartTooltip />} />
        <Line dataKey="count" type="monotone" stroke={color} strokeWidth={2.5} dot={{ r: 3, fill: color }} activeDot={{ r: 5 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

function StatusBadge({ status }) {
  return <span className={`status-badge ${statusColor[status] || 'slate'}`}><i />{status}</span>;
}

function TicketDetails({ ticket, onClose }) {
  const dialogRef = useRef(null);
  const [activities, setActivities] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!dialogRef.current.open) dialogRef.current.showModal();
  }, []);
  useEffect(() => {
    let active = true;
    api.ticket(ticket.id)
      .then((result) => { if (active) setActivities(result.activities); })
      .catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, [ticket.id]);
  const delay = ticket.overdue_days > 0 ? `${ticket.overdue_days} days overdue`
    : ticket.delay_days > 0 ? `${ticket.delay_days} days late`
      : ticket.actual_date ? 'On time' : '—';
  const details = [
    ['Raised By', ticket.raised_by], ['Assigned To', ticket.assigned_to], ['PC Accountable', ticket.accountable],
    ['Department', ticket.department], ['Source', ticket.source], ['Urgency', ticket.urgency],
    ['Date of Issue', formatDate(ticket.issue_date)], ['Planned Resolution', formatDate(ticket.planned_date)],
    ['Actual Resolution', formatDate(ticket.actual_date)], ['Delay', delay],
    ...(ticket.category ? [['Category', ticket.category]] : [])
  ];
  return (
    <dialog ref={dialogRef} className="ticket-dialog" aria-labelledby="ticket-dialog-title" onClose={onClose}
      onClick={(event) => { if (event.target === dialogRef.current) dialogRef.current.close(); }}>
      <div className="ticket-dialog-content">
        <header>
          <div><h2 id="ticket-dialog-title">{ticket.ticket_number}</h2><p>{ticket.project}</p></div>
          <StatusBadge status={ticket.status} />
          <button type="button" className="ticket-dialog-close" aria-label="Close ticket details" onClick={() => dialogRef.current.close()}><X size={18} /></button>
        </header>
        <div className="ticket-dialog-body">
          <h3>Issue</h3>
          <p className="ticket-dialog-issue">{ticket.description}</p>
          <dl>{details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}</dl>
          <h3>History</h3>
          {error ? <p className="ticket-dialog-error">Could not load the history: {error}</p>
            : !activities ? <p className="muted">Loading history…</p>
              : !activities.length ? <p className="muted">No history recorded.</p>
                : <ul>{activities.map((activity, index) => (
                  <li key={index}><b>{activity.action}</b><span>{activity.detail}</span>
                    <time dateTime={activity.created_at}>{new Date(activity.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })}</time></li>
                ))}</ul>}
        </div>
      </div>
    </dialog>
  );
}

function TicketTable({ tickets, onStatusChange, onDone, editableStatuses = [], compact = false }) {
  const [selected, setSelected] = useState(null);
  if (!tickets.length) return <div className="empty-state"><Ticket size={24} /><b>No tickets found</b><span>Try changing the filters or create a new ticket.</span></div>;
  return (
    <><div className="table-scroll"><table className={compact ? 'compact-table' : ''}>
      <thead><tr>
        <th>Ticket No.</th><th>Project</th><th>Issue</th><th>Assigned To</th>
        {!compact && <th>Planned Resolution</th>}
        <th>Status</th>{!compact && <th>Urgency</th>}
        {!compact && <th>Delay</th>}
        {onDone && <th>Complete</th>}
      </tr></thead>
      <tbody>{tickets.map((ticket) => {
        const nextStatuses = editableStatuses.filter((status) => allowedStatusTransitions[ticket.status]?.includes(status));
        // The whole row opens the ticket, except the status list and Done button inside it.
        return <tr key={ticket.id} className="ticket-row" onClick={(event) => { if (!event.target.closest('select, button')) setSelected(ticket); }}>
          <td><button type="button" className="ticket-link" aria-label={`View details of ${ticket.ticket_number}`} onClick={() => setSelected(ticket)}>{ticket.ticket_number}</button></td>
          <td className="project-cell">{ticket.project}</td>
          <td className="issue-cell" title={ticket.description}>{ticket.description}</td>
          <td>{ticket.assigned_to}</td>
          {!compact && <td>{formatDate(ticket.planned_date)}</td>}
          <td>
            {onStatusChange && nextStatuses.length > 0
              ? <select aria-label={`Update status for ${ticket.ticket_number}`} value={ticket.status} onChange={(event) => onStatusChange(ticket, event.target.value)}>
                {[ticket.status, ...nextStatuses].map((status) => <option key={status}>{status}</option>)}
              </select>
              : <StatusBadge status={ticket.status} />}
          </td>
          {!compact && <td><span className={`urgency urgency-${ticket.urgency.toLowerCase().replace(' ', '-')}`}>{ticket.urgency}</span></td>}
          {!compact && <td>{ticket.overdue_days > 0 ? <span className="delay-value">{ticket.overdue_days}d overdue</span> : ticket.delay_days > 0 ? `${ticket.delay_days}d late` : '—'}</td>}
          {onDone && <td>{['Draft', 'Resolved', 'Closed', 'Cancelled'].includes(ticket.status) ? '—'
            : <button className="secondary-button" onClick={() => onDone(ticket)} aria-label={`Mark ${ticket.ticket_number} as done`}><Check size={14} /> Done</button>}</td>}
        </tr>;
      })}</tbody>
    </table></div>
    {selected && <TicketDetails key={selected.id} ticket={selected} onClose={() => setSelected(null)} />}</>
  );
}

// Calendar date in India (UTC+05:30, no daylight saving), as YYYY-MM-DD.
function indiaDate(daysAgo = 0) {
  return new Date(Date.now() + 5.5 * 3600000 - daysAgo * 86400000).toISOString().slice(0, 10);
}

// Days allowed for each urgency come from Priority & SLA in Master Settings.
function plannedDate(issueDate, days) {
  if (!issueDate || !days) return '';
  return new Date(Date.parse(issueDate) + days * 86400000).toISOString().slice(0, 10);
}

function formatDate(value) {
  if (!value) return '—';
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function ResolutionPerformance({ summary }) {
  return (
    <div className="resolution-content">
      <div className="performance-ring" style={{ '--percent': `${summary.onTimePercent}%` }}><div><b>{summary.onTimePercent}%</b><span>On-Time</span></div></div>
      <div className="resolution-stats">
        <div><span className="dot green-dot" />On-Time Resolved<b>{summary.onTimePercent}%</b></div>
        <div><span className="dot red-dot" />Delayed Resolved<b>{summary.delayedPercent}%</b></div>
        <div className="resolution-average"><Clock3 size={16} /><span>Avg. Resolution Time<b>{summary.averageResolutionDays} Days</b></span></div>
      </div>
    </div>
  );
}

function Dashboard({ summary, loading, onFilter, onRangeChange, dateRange }) {
  const [chart, setChart] = useState('Monthly Ticket Creation');
  if (loading && !summary) return <div className="loading-state">Loading dashboard…</div>;
  if (!summary) return null;
  const urgencyColors = { Highest: '#183f7a', High: '#2865a2', Moderate: '#3f83bb', Low: '#68a9d2', 'Very Low': '#a8d1e9', 'Not specified': '#a7b3c1' };
  const statusColors = { Open: '#5a9fcf', Assigned: '#2865a2', 'In Progress': '#183f7a', Overdue: '#c84c4c', Resolved: '#74bd9f', Closed: '#27805f', 'On Hold': '#a7b3c1' };
  const charts = {
    'Monthly Ticket Creation': () => <TrendChart data={summary.createdMonthly} color="#2865a2" />,
    'Ticket Status Distribution': () => <DonutChart data={summary.statusCounts.filter((item) => item.count)} total={summary.total} colorMap={statusColors} onSelect={onFilter} />,
    'Project-wise Ticket Distribution': () => <RankChart data={summary.projectCounts} onSelect={(value) => onFilter('', value)} />,
    'Employee-wise Ticket Assignment': () => <RankChart data={summary.employeeCounts} onSelect={(value) => onFilter('', '', value)} />,
    'Urgency Distribution': () => <DonutChart data={summary.urgencyCounts} total={summary.total} colorMap={urgencyColors} onSelect={(value) => onFilter('', '', '', value)} />,
    'Resolution Performance': () => <ResolutionPerformance summary={summary} />
  };
  return (
    <div className="page-content">
      <PageHeading icon={Grid2X2} title="Dashboard" description="Help ticket performance at a glance"
        action={<select className="select-control" aria-label="Date range" value={dateRange} onChange={(event) => onRangeChange(event.target.value)}><option value="all">All available data</option><option value="30">Last 30 days</option><option value="180">Last 6 months</option></select>} />
      <div className="metric-grid">
        <MetricCard label="Total Tickets" value={summary.total} note="All registered tickets" icon={Ticket} color="navy" onClick={() => onFilter('')} />
        <MetricCard label="Open Tickets" value={summary.open} note="Awaiting action" icon={Clock3} color="blue" onClick={() => onFilter('Open')} />
        <MetricCard label="In Progress" value={summary.inProgress} note="Currently being handled" icon={Activity} color="orange" onClick={() => onFilter('In Progress')} />
        <MetricCard label="Overdue Tickets" value={summary.overdue} note="Past planned date" icon={AlertCircle} color="red" onClick={() => onFilter('Overdue')} />
        <MetricCard label="Resolved" value={summary.resolved} note="Awaiting or completed closure" icon={Check} color="green" onClick={() => onFilter('Resolved')} />
        <MetricCard label="Closed" value={summary.closed} note="Successfully closed" icon={Flag} color="purple" onClick={() => onFilter('Closed')} />
      </div>

      <Panel title="Data Visualization" icon={FileBarChart} className="chart-panel"
        action={<select className="select-control" aria-label="Choose a chart" value={chart} onChange={(event) => setChart(event.target.value)}>
          {Object.keys(charts).map((name) => <option key={name}>{name}</option>)}
        </select>}>
        {charts[chart]()}
      </Panel>
      <div className="tables-grid">
        <Panel title="Recent Tickets" icon={ListChecks} action={<NavLink className="panel-link" to="/tickets">View All <ArrowRight size={14} /></NavLink>}>
          <TicketTable tickets={summary.recentTickets} compact />
        </Panel>
        <Panel title="Overdue Tickets" icon={AlertCircle} action={<NavLink className="panel-link" to="/tickets?status=Overdue">View All <ArrowRight size={14} /></NavLink>}>
          {summary.overdueTickets.length ? <div className="table-scroll"><table className="compact-table">
            <thead><tr><th>Ticket No.</th><th>Project</th><th>Assigned To</th><th>Days Overdue</th><th>Urgency</th></tr></thead>
            <tbody>{summary.overdueTickets.map((ticket) => <tr key={ticket.id}><td className="ticket-number">{ticket.ticket_number}</td><td>{ticket.project}</td><td>{ticket.assigned_to}</td><td className="delay-value">{ticket.overdue_days}</td><td><span className={`urgency urgency-${ticket.urgency.toLowerCase()}`}>{ticket.urgency}</span></td></tr>)}</tbody>
          </table></div> : <div className="no-overdue"><Check size={18} />No overdue tickets in this view.</div>}
        </Panel>
      </div>
    </div>
  );
}

function TicketsPage({ title, tickets, loading, search, setSearch, filter, setFilter, onStatusChange, onDone, user, lookups }) {
  const [searchParams] = useSearchParams();
  useEffect(() => {
    const status = searchParams.get('status');
    if (status) setFilter((current) => ({ ...current, status }));
  }, [searchParams, setFilter]);
  const filtered = tickets.filter((ticket) => {
    if (title === 'My Assigned Tickets' && ticket.assigned_to.toLowerCase() !== user.displayName.toLowerCase()) return false;
    if (filter.project && ticket.project !== filter.project) return false;
    if (filter.employee && ticket.assigned_to !== filter.employee) return false;
    if (filter.urgency && ticket.urgency !== filter.urgency) return false;
    if (filter.status === 'Overdue' && !ticket.overdue_days) return false;
    if (filter.status && filter.status !== 'Overdue' && ticket.status !== filter.status) return false;
    return true;
  });
  const exportCsv = () => {
    const columns = ['ticket_number', 'project', 'source', 'issue_date', 'raised_by', 'accountable', 'description', 'assigned_to', 'planned_date', 'actual_date', 'status', 'urgency', 'department', 'category'];
    const csv = [columns.join(','), ...filtered.map((ticket) => columns.map((key) => `"${String(ticket[key] ?? '').replaceAll('"', '""')}"`).join(','))].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'help-tickets.csv';
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="page-content">
      <PageHeading icon={Ticket} title={title} description={`${filtered.length} ticket${filtered.length === 1 ? '' : 's'} in this view`}
        action={['Administrator', 'PC Accountable', 'Ticket Creator'].includes(user.role) &&
          <NavLink to="/new-ticket" className="primary-button"><CirclePlus size={16} /> Raise New Ticket</NavLink>} />
      {filter.project && <div className="filter-chip">Project: {filter.project}<button onClick={() => setFilter({})} aria-label="Clear project filter"><X size={14} /></button></div>}
      <section className="panel tickets-panel">
        <div className="ticket-toolbar">
          <label className="table-search"><Search size={16} /><input placeholder="Search tickets..." value={search} onChange={(event) => setSearch(event.target.value)} /></label>
          <select className="select-control" value={filter.status || ''} onChange={(event) => setFilter((old) => ({ ...old, status: event.target.value }))}>
            <option value="">All statuses</option><option>Open</option><option>Assigned</option><option>In Progress</option><option>On Hold</option><option>Resolved</option><option>Closed</option><option value="Overdue">Overdue</option>
          </select>
          <select className="select-control" value={filter.urgency || ''} onChange={(event) => setFilter((old) => ({ ...old, urgency: event.target.value }))}>
            <option value="">All urgency</option>{[...new Set([...lookups.urgencies, ...tickets.map((ticket) => ticket.urgency)])].map((urgency) => <option key={urgency}>{urgency}</option>)}
          </select>
          <button className="secondary-button" onClick={exportCsv}><ArrowDown size={15} /> Export CSV</button>
        </div>
        {loading ? <div className="loading-state">Loading tickets…</div> : <TicketTable tickets={filtered} onStatusChange={onStatusChange} onDone={onDone} editableStatuses={(roleStatusOptions[user.role] || []).filter((status) => lookups.statuses.includes(status))} />}
      </section>
    </div>
  );
}

function ProjectPicker({ options, value, onChange }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const search = value.trim().toLowerCase();
  // Show every project until the user types, so a chosen project can be changed easily.
  const matches = typed && search ? options.filter((option) => option.toLowerCase().includes(search)) : options;
  const isNew = search && !options.some((option) => option.toLowerCase() === search);

  useEffect(() => {
    if (open && active >= 0) listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const show = () => {
    if (open) return;
    setTyped(false);
    setActive(options.indexOf(value));
    setOpen(true);
  };
  const choose = (option) => {
    onChange(option);
    setOpen(false);
  };
  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) return show();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((current) => Math.max(0, Math.min(matches.length - 1, current + step)));
    } else if (event.key === 'Enter' && open) {
      event.preventDefault();
      if (matches[active]) choose(matches[active]);
      else setOpen(false);
    } else if (event.key === 'Escape') setOpen(false);
  };

  return (
    <div className="form-field project-picker">
      <label htmlFor="project-input">Project Name *</label>
      <div className="project-picker-control">
        <input id="project-input" ref={inputRef} required autoComplete="off" placeholder="Choose or type a project"
          role="combobox" aria-expanded={open} aria-controls="project-list" aria-autocomplete="list"
          aria-activedescendant={open && matches[active] ? `project-option-${active}` : undefined}
          value={value} onClick={show} onKeyDown={onKeyDown} onBlur={() => setOpen(false)}
          onChange={(event) => { onChange(event.target.value); setTyped(true); setActive(-1); setOpen(true); }} />
        <button type="button" tabIndex={-1} aria-label="Show projects" onMouseDown={(event) => event.preventDefault()}
          onClick={() => { inputRef.current.focus(); if (open) setOpen(false); else show(); }}><ChevronDown size={15} /></button>
        {open && (
          <div className="project-menu" onMouseDown={(event) => event.preventDefault()}>
            <ul id="project-list" role="listbox" aria-label="Projects" ref={listRef}>
              {matches.map((option, index) => (
                <li key={option} id={`project-option-${index}`} role="option" aria-selected={option === value}
                  className={index === active ? 'active' : ''} onMouseEnter={() => setActive(index)} onClick={() => choose(option)}>
                  <span>{option}</span>{option === value && <Check size={14} />}
                </li>
              ))}
            </ul>
            {typed && isNew && <p>“{value.trim()}” will be added as a new project.</p>}
            {!options.length && !search && <p>No projects yet. Type a name to add one.</p>}
          </div>
        )}
      </div>
    </div>
  );
}

function NewTicket({ lookups, onCreate }) {
  const navigate = useNavigate();
  const [values, setValues] = useState(() => {
    const issueDate = indiaDate();
    const usual = (options, name) => (options.includes(name) ? name : '');
    const urgency = usual(lookups.urgencies, 'Moderate');
    return {
      source: 'Email', urgency, department: usual(lookups.departments, 'Project'),
      issue_date: issueDate, planned_date: plannedDate(issueDate, lookups.priorityDays[urgency])
    };
  });
  const change = (name, value) => setValues((current) => {
    const next = { ...current, [name]: value };
    if (name === 'urgency' || name === 'issue_date') next.planned_date = plannedDate(next.issue_date, lookups.priorityDays[next.urgency]);
    return next;
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const fields = [
    ['project', 'Project Name', lookups.projects],
    ['source', 'Source', lookups.sources],
    ['issue_date', 'Date of Issue', 'date'],
    ['raised_by', 'Raised By', lookups.employees],
    ['accountable', 'PC Accountable', lookups.employees],
    ['department', 'Department', lookups.departments],
    ['urgency', 'Urgency', lookups.urgencies],
    ['assigned_to', 'Problem Assigned To', lookups.employees],
    ['planned_date', 'Planned Resolution Date', 'date'],
    ...(lookups.categories.length ? [['category', 'Category', lookups.categories]] : [])
  ];
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const ticket = await api.createTicket(values);
      await onCreate(ticket);
      navigate('/tickets');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="page-content form-page">
      <PageHeading icon={CirclePlus} title="Raise New Ticket" description="Create a help ticket and assign it to the right team." />
      <form className="panel ticket-form" onSubmit={submit}>
        <div className="form-section-title"><Ticket size={17} /><div><b>Ticket information</b><span>Required fields are marked with an asterisk.</span></div></div>
        <div className="form-grid">
          {fields.map(([name, label, options]) => name === 'project'
            ? <ProjectPicker key={name} options={options} value={values.project || ''} onChange={(value) => change('project', value)} />
            : (
            <label key={name} className="form-field"><span>{label}{name === 'category' ? '' : ' *'}</span>
              {options === 'date'
                ? <input type="date" required value={values[name] || ''} onChange={(event) => change(name, event.target.value)} />
                : <select required={name !== 'category'} value={values[name] || ''} onChange={(event) => change(name, event.target.value)}>
                  <option value="">Select {label}</option>{options.map((option) => <option key={option}>{option}</option>)}
                </select>}
            </label>
          ))}
          <label className="form-field full-field"><span>Issue / Detailed Problem Explanation *</span>
            <textarea required rows="4" placeholder="Describe the issue, impact and any relevant context…" value={values.description || ''} onChange={(event) => setValues({ ...values, description: event.target.value })} />
          </label>
        </div>
        {error && <div className="form-error"><AlertCircle size={16} />{error}</div>}
        <div className="form-footer"><button type="button" className="secondary-button" onClick={() => navigate(-1)}>Cancel</button><button className="primary-button" disabled={saving}>{saving ? 'Submitting…' : 'Submit Ticket'}<ArrowRight size={15} /></button></div>
      </form>
    </div>
  );
}

function InsightsPage({ title, icon: Icon, summary }) {
  const byProject = title.includes('Project');
  const rows = [...((byProject ? summary.projectMetrics : summary.employeeMetrics) || [])]
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  return (
    <div className="page-content">
      <PageHeading icon={Icon} title={title} description="Live performance calculated from ticket records." />
      <section className="panel insight-panel"><div className="table-scroll"><table>
        <thead><tr><th>{byProject ? 'Project' : 'Employee'}</th><th>Total Tickets</th><th>Pending</th>{!byProject && <th>On-Time Resolution</th>}<th>Ticket Register</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.name}><td className="project-cell">{row.name}</td><td>{row.total}</td><td>{row.pending}</td>{!byProject && <td>{row.resolved ? `${Math.round(row.onTimeResolved / row.resolved * 100)}%` : '—'}</td>}<td><NavLink className="panel-link" to="/tickets">View tickets <ArrowRight size={14} /></NavLink></td></tr>)}</tbody>
      </table></div></section>
    </div>
  );
}

const reportChartColors = {
  total: '#183f7a',
  assigned: '#2865a2',
  resolved: '#27805f',
  pending: '#e5a13b',
  overdue: '#c84c4c'
};

function ReportMetric({ icon: Icon, label, value, note, color }) {
  return (
    <article className="report-metric" style={{ '--report-color': color }}>
      <span className="report-metric-icon"><Icon size={19} /></span>
      <div><span>{label}</span><b>{value}</b><small>{note}</small></div>
    </article>
  );
}

function ReportBarChart({ rows, metrics }) {
  if (!rows.length) return <div className="empty-chart">No ticket data available for this report.</div>;
  return (
    <div className="report-chart-scroll">
      <ResponsiveContainer width="100%" height={Math.max(280, rows.length * 58)}>
        <BarChart data={rows} layout="vertical" margin={{ top: 8, right: 18, left: 4, bottom: 8 }} barGap={3}>
          <CartesianGrid stroke="#e8eef5" horizontal={false} />
          <XAxis type="number" allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
          <YAxis dataKey="name" type="category" width={132} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#18365e' }} />
          <Tooltip content={<MultiMetricTooltip />} />
          <Legend verticalAlign="bottom" height={34} wrapperStyle={{ fontSize: 12, color: '#52657d' }} />
          {metrics.map(({ key, label }) => (
            <Bar key={key} dataKey={key} name={label} fill={reportChartColors[key]} radius={[0, 5, 5, 0]} maxBarSize={17} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function OnTimeRateList({ rows }) {
  if (!rows.length) return <div className="empty-chart">No completed tickets to compare yet.</div>;
  return (
    <div className="on-time-rate-list">
      {rows.map((row) => {
        const rate = row.resolved ? Math.round(row.onTimeResolved / row.resolved * 100) : null;
        return (
          <div className="on-time-rate-row" key={row.name}>
            <div className="on-time-rate-heading">
              <span><b>{row.name}</b><small>{row.resolved ? `${row.onTimeResolved} of ${row.resolved} resolved on time` : 'No resolved tickets yet'}</small></span>
              <strong>{rate === null ? '—' : `${rate}%`}</strong>
            </div>
            <div className="on-time-rate-track" role="progressbar" aria-label={`${row.name} on-time resolution rate`}
              aria-valuenow={rate ?? 0} aria-valuemin="0" aria-valuemax="100">
              <span style={{ width: `${rate ?? 0}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function EmployeePerformancePage({ summary }) {
  const rows = summary.employeeMetrics || [];
  const chartRows = rows.map((row) => ({
    ...row,
    assigned: row.total,
    onTimeRate: row.resolved ? Math.round(row.onTimeResolved / row.resolved * 100) : 0
  })).sort((a, b) => b.assigned - a.assigned || a.name.localeCompare(b.name));
  const totals = rows.reduce((result, row) => ({
    assigned: result.assigned + row.total,
    resolved: result.resolved + row.resolved,
    pending: result.pending + row.pending,
    overdue: result.overdue + row.overdue,
    onTimeResolved: result.onTimeResolved + row.onTimeResolved
  }), { assigned: 0, resolved: 0, pending: 0, overdue: 0, onTimeResolved: 0 });
  const overallOnTime = totals.resolved ? Math.round(totals.onTimeResolved / totals.resolved * 100) : null;
  const chartWidth = Math.max(560, chartRows.length * 105);

  return (
    <div className="page-content report-page">
      <PageHeading icon={UsersRound} title="Employee Performance" description="Compare workload, delivery status and on-time resolution across employees." />
      <div className="report-metric-grid">
        <ReportMetric icon={UsersRound} label="Employees" value={rows.length} note="With assigned tickets" color="#183f7a" />
        <ReportMetric icon={Ticket} label="Assigned" value={totals.assigned} note="Tickets in scope" color="#2865a2" />
        <ReportMetric icon={Check} label="Resolved" value={totals.resolved} note="Includes closed tickets" color="#27805f" />
        <ReportMetric icon={Clock3} label="Pending" value={totals.pending} note="Awaiting resolution" color="#c58a27" />
        <ReportMetric icon={AlertCircle} label="Overdue" value={totals.overdue} note="Past planned date" color="#c84c4c" />
        <ReportMetric icon={Activity} label="On time" value={overallOnTime === null ? '—' : `${overallOnTime}%`} note="Of resolved tickets" color="#3f83bb" />
      </div>
      <div className="report-compare-grid">
        <Panel title="Ticket workload by employee" icon={Ticket}>
          <p className="report-note">Assigned, resolved, pending and overdue ticket counts. Overdue is included in pending.</p>
          {chartRows.length ? <div className="employee-chart-scroll"><div style={{ minWidth: `${chartWidth}px` }}>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={chartRows} margin={{ top: 12, right: 12, left: -12, bottom: 36 }} barGap={3}>
                <CartesianGrid stroke="#e8eef5" vertical={false} />
                <XAxis dataKey="name" interval={0} angle={chartRows.length > 4 ? -18 : 0}
                  textAnchor={chartRows.length > 4 ? 'end' : 'middle'} height={chartRows.length > 4 ? 58 : 36}
                  axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#18365e' }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip content={<MultiMetricTooltip />} />
                <Legend verticalAlign="top" height={32} wrapperStyle={{ fontSize: 12, color: '#52657d' }} />
                <Bar dataKey="assigned" name="Assigned" fill={reportChartColors.assigned} radius={[5, 5, 0, 0]} maxBarSize={24} />
                <Bar dataKey="resolved" name="Resolved" fill={reportChartColors.resolved} radius={[5, 5, 0, 0]} maxBarSize={24} />
                <Bar dataKey="pending" name="Pending" fill={reportChartColors.pending} radius={[5, 5, 0, 0]} maxBarSize={24} />
                <Bar dataKey="overdue" name="Overdue" fill={reportChartColors.overdue} radius={[5, 5, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div></div> : <div className="empty-chart">No employee ticket data available.</div>}
        </Panel>
        <Panel title="On-time resolution rate" icon={Activity}>
          <p className="report-note">Share of resolved tickets completed by the planned date. Gray bars indicate no resolved tickets.</p>
          {chartRows.length ? <div className="employee-chart-scroll"><div style={{ minWidth: `${chartWidth}px` }}>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={chartRows} margin={{ top: 12, right: 12, left: -12, bottom: 36 }}>
                <CartesianGrid stroke="#e8eef5" vertical={false} />
                <XAxis dataKey="name" interval={0} angle={chartRows.length > 4 ? -18 : 0}
                  textAnchor={chartRows.length > 4 ? 'end' : 'middle'} height={chartRows.length > 4 ? 58 : 36}
                  axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#18365e' }} />
                <YAxis domain={[0, 100]} tickFormatter={(value) => `${value}%`}
                  axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip content={<MultiMetricTooltip percentKeys={['onTimeRate']} />} />
                <Bar dataKey="onTimeRate" name="On-time rate" radius={[6, 6, 0, 0]} maxBarSize={36}>
                  {chartRows.map((row) => <Cell key={row.name} fill={row.resolved ? '#27805f' : '#c5d0dc'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div></div> : <div className="empty-chart">No employee ticket data available.</div>}
        </Panel>
      </div>
      <Panel title="Employee summary" icon={ListChecks}>
        <p className="report-note">A ticket finished on or before its planned date is on time. Percentages use completed tickets only.</p>
        <div className="table-scroll"><table>
          <thead><tr><th>Employee</th><th>Tickets</th><th>Completed</th><th>Not done</th><th>Overdue now</th><th>Done late</th><th>Late %</th><th>On time %</th></tr></thead>
          <tbody>{chartRows.map((row) => {
            const late = row.resolved - row.onTimeResolved;
            return <tr key={row.name}><td className="project-cell">{row.name}</td><td>{row.total}</td><td>{row.resolved}</td><td>{row.pending}</td><td>{row.overdue}</td><td>{late}</td>
              <td>{row.resolved ? `${100 - row.onTimeRate}%` : '—'}</td><td>{row.resolved ? `${row.onTimeRate}%` : '—'}</td></tr>;
          })}</tbody>
        </table></div>
      </Panel>
    </div>
  );
}

function DepartmentReportsPage({ summary }) {
  const rows = summary.departmentMetrics || [];
  const chartRows = rows.map((row) => ({
    ...row,
    onTimeRate: row.resolved ? Math.round(row.onTimeResolved / row.resolved * 100) : 0
  })).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  const totals = rows.reduce((result, row) => ({
    tickets: result.tickets + row.total,
    resolved: result.resolved + row.resolved,
    pending: result.pending + row.pending,
    overdue: result.overdue + row.overdue,
    onTimeResolved: result.onTimeResolved + row.onTimeResolved
  }), { tickets: 0, resolved: 0, pending: 0, overdue: 0, onTimeResolved: 0 });
  const overallOnTime = totals.resolved ? Math.round(totals.onTimeResolved / totals.resolved * 100) : null;
  const chartWidth = Math.max(560, chartRows.length * 105);

  return (
    <div className="page-content report-page">
      <PageHeading icon={FileBarChart} title="Department-wise Reports" description="Compare ticket volume, backlog and resolution quality by department." />
      <div className="report-metric-grid">
        <ReportMetric icon={BriefcaseBusiness} label="Departments" value={rows.length} note="With ticket activity" color="#183f7a" />
        <ReportMetric icon={Ticket} label="Total tickets" value={totals.tickets} note="Across all departments" color="#2865a2" />
        <ReportMetric icon={Check} label="Resolved" value={totals.resolved} note="Includes closed tickets" color="#27805f" />
        <ReportMetric icon={Clock3} label="Pending" value={totals.pending} note="Awaiting resolution" color="#c58a27" />
        <ReportMetric icon={AlertCircle} label="Overdue" value={totals.overdue} note="Past planned date" color="#c84c4c" />
        <ReportMetric icon={Activity} label="On time" value={overallOnTime === null ? '—' : `${overallOnTime}%`} note="Of resolved tickets" color="#3f83bb" />
      </div>
      <div className="report-compare-grid">
        <Panel title="Ticket workload by department" icon={FileBarChart}>
          <p className="report-note">Overdue tickets are included in pending totals.</p>
          {chartRows.length ? <div className="employee-chart-scroll"><div style={{ minWidth: `${chartWidth}px` }}>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={chartRows} margin={{ top: 12, right: 12, left: -12, bottom: 36 }} barGap={3}>
                <CartesianGrid stroke="#e8eef5" vertical={false} />
                <XAxis dataKey="name" interval={0} angle={chartRows.length > 4 ? -18 : 0}
                  textAnchor={chartRows.length > 4 ? 'end' : 'middle'} height={chartRows.length > 4 ? 58 : 36}
                  axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#18365e' }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip content={<MultiMetricTooltip />} />
                <Legend verticalAlign="top" height={32} wrapperStyle={{ fontSize: 12, color: '#52657d' }} />
                <Bar dataKey="total" name="Total" fill={reportChartColors.total} radius={[5, 5, 0, 0]} maxBarSize={24} />
                <Bar dataKey="resolved" name="Resolved" fill={reportChartColors.resolved} radius={[5, 5, 0, 0]} maxBarSize={24} />
                <Bar dataKey="pending" name="Pending" fill={reportChartColors.pending} radius={[5, 5, 0, 0]} maxBarSize={24} />
                <Bar dataKey="overdue" name="Overdue" fill={reportChartColors.overdue} radius={[5, 5, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div></div> : <div className="empty-chart">No department ticket data available.</div>}
        </Panel>
        <Panel title="On-time resolution rate" icon={Activity}>
          <p className="report-note">Share of resolved tickets completed by the planned date. Gray bars indicate no resolved tickets.</p>
          {chartRows.length ? <div className="employee-chart-scroll"><div style={{ minWidth: `${chartWidth}px` }}>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={chartRows} margin={{ top: 12, right: 12, left: -12, bottom: 36 }}>
                <CartesianGrid stroke="#e8eef5" vertical={false} />
                <XAxis dataKey="name" interval={0} angle={chartRows.length > 4 ? -18 : 0}
                  textAnchor={chartRows.length > 4 ? 'end' : 'middle'} height={chartRows.length > 4 ? 58 : 36}
                  axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#18365e' }} />
                <YAxis domain={[0, 100]} tickFormatter={(value) => `${value}%`}
                  axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip content={<MultiMetricTooltip percentKeys={['onTimeRate']} />} />
                <Bar dataKey="onTimeRate" name="On-time rate" radius={[6, 6, 0, 0]} maxBarSize={36}>
                  {chartRows.map((row) => <Cell key={row.name} fill={row.resolved ? '#27805f' : '#c5d0dc'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div></div> : <div className="empty-chart">No department ticket data available.</div>}
        </Panel>
      </div>
    </div>
  );
}

function AuthPage({ initialError, onAuthenticated, demoAccounts = [] }) {
  const [values, setValues] = useState({ username: '', password: '' });
  const [error, setError] = useState(initialError || '');
  const [saving, setSaving] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      const user = await api.login({ username: values.username, password: values.password });
      onAuthenticated(user);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };
  return (
    <main className="auth-page">
      <section className="auth-card">
        <img src="/vishal-technopower-logo.png" alt="Vishal Technopower" />
        <div className="auth-icon"><LockKeyhole size={21} /></div>
        <h1>Sign in to Help Tickets</h1>
        <p>Use your company account to continue.</p>
        <form onSubmit={submit}>
          <label className="form-field"><span>Username</span><input required autoComplete="username" value={values.username} onChange={(event) => setValues({ ...values, username: event.target.value })} /></label>
          <label className="form-field"><span>Password</span><input required type="password" autoComplete="current-password" value={values.password} onChange={(event) => setValues({ ...values, password: event.target.value })} /></label>
          {error && <div className="form-error"><AlertCircle size={16} />{error}</div>}
          <button className="primary-button auth-submit" disabled={saving}>{saving ? 'Please wait…' : 'Sign in'}<ArrowRight size={15} /></button>
          {demoAccounts.length > 0 && <div className="demo-access">
            <b>Development demo accounts</b>
            <span>Choose an account to fill its demo credentials.</span>
            {demoAccounts.map((account) => (
              <button key={account.email} type="button" className="demo-account-button"
                onClick={() => setValues((current) => ({ ...current, username: account.email, password: account.password }))}>
                <span>{account.role}</span><small>{account.email}</small>
              </button>
            ))}
          </div>}
        </form>
      </section>
    </main>
  );
}

function UsersPage() {
  const [users, setUsers] = useState([]);
  const [values, setValues] = useState({ displayName: '', email: '', password: '', role: 'Assigned Employee' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(null);
  const loadUsers = useCallback(async () => {
    const result = await api.users();
    setUsers(result);
  }, []);
  useEffect(() => { loadUsers().catch((requestError) => setError(requestError.message)); }, [loadUsers]);
  const createUser = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.createUser(values);
      setValues({ displayName: '', email: '', password: '', role: 'Assigned Employee' });
      await loadUsers();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };
  const setActive = async (user) => {
    setError('');
    try {
      await api.setUserActive(user.id, !user.active);
      await loadUsers();
    } catch (requestError) {
      setError(requestError.message);
    }
  };
  const saveEmail = async (event) => {
    event.preventDefault();
    setError('');
    try {
      await api.setUserEmail(editing.id, editing.email);
      setEditing(null);
      await loadUsers();
    } catch (requestError) {
      setError(requestError.message);
    }
  };
  const setRole = async (user, role) => {
    setError('');
    try {
      await api.setUserRole(user.id, role);
      await loadUsers();
    } catch (requestError) {
      setError(requestError.message);
    }
  };
  return (
    <div className="page-content form-page">
      <PageHeading icon={UsersRound} title="User Management" description="Create local accounts and assign application roles." />
      {error && <div className="global-error"><AlertCircle size={16} />{error}</div>}
      <form className="panel ticket-form" autoComplete="off" onSubmit={createUser}>
        <div className="form-section-title"><UserPlus size={17} /><div><b>Add a user</b><span>Passwords must be at least 12 characters.</span></div></div>
        <div className="form-grid user-form-grid">
          <label className="form-field"><span>Full name</span><input required minLength="2" value={values.displayName} onChange={(event) => setValues({ ...values, displayName: event.target.value })} /></label>
          <label className="form-field"><span>Email address</span><input required type="email" name="new-user-email" autoComplete="off" placeholder="name@company.com" value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} /></label>
          <label className="form-field"><span>Role</span><select value={values.role} onChange={(event) => setValues({ ...values, role: event.target.value })}>{roles.map((role) => <option key={role}>{role}</option>)}</select></label>
          <label className="form-field"><span>Initial password</span><input required type="password" name="new-user-password" autoComplete="new-password" minLength="12" value={values.password} onChange={(event) => setValues({ ...values, password: event.target.value })} /></label>
        </div>
        <div className="form-footer"><button className="primary-button" disabled={saving}>{saving ? 'Creating…' : 'Create account'}<UserPlus size={15} /></button></div>
      </form>
      <section className="panel user-list-panel">
        <div className="panel-heading"><div><UsersRound size={16} /><h2>Application users</h2></div></div>
        <div className="table-scroll"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Access</th></tr></thead>
          <tbody>{users.map((user) => <tr key={user.id}><td className="project-cell">{user.displayName}</td><td>{editing?.id === user.id
            ? <form className="email-edit" onSubmit={saveEmail}>
              <input autoFocus required type="email" autoComplete="off" aria-label={`Email address for ${user.displayName}`} value={editing.email}
                onChange={(event) => setEditing({ ...editing, email: event.target.value })} onKeyDown={(event) => { if (event.key === 'Escape') setEditing(null); }} />
              <button className="primary-button">Save</button><button type="button" className="secondary-button" onClick={() => setEditing(null)}>Cancel</button>
            </form>
            : <span className="email-view">{user.email}<button type="button" className="secondary-button" aria-label={`Edit email of ${user.displayName}`} onClick={() => setEditing({ id: user.id, email: user.email })}>Edit</button></span>}</td><td><select className="select-control role-select" value={user.role} onChange={(event) => setRole(user, event.target.value)}>{roles.map((role) => <option key={role}>{role}</option>)}</select></td><td>{user.active ? 'Active' : 'Inactive'}</td><td><button className="secondary-button user-toggle" onClick={() => setActive(user)}>{user.active ? 'Deactivate' : 'Reactivate'}</button></td></tr>)}</tbody>
        </table></div>
      </section>
    </div>
  );
}

function AccessDenied() {
  return <div className="page-content"><section className="panel access-denied"><ShieldCheck size={26} /><h1>Access restricted</h1><p>Your account role does not allow access to this section.</p></section></div>;
}

function allowRole(user, allowedRoles, element) {
  return allowedRoles.includes(user.role) ? element : <AccessDenied />;
}

function ComingSoon({ title, icon: Icon }) {
  return <div className="page-content"><PageHeading icon={Icon} title={title} /><section className="panel coming-soon"><div><Settings size={24} /><b>{title}</b><span>This module will be available when authentication and data-import workflows are configured.</span></div></section></div>;
}

export default function App() {
  const navigate = useNavigate();
  const [authState, setAuthState] = useState('checking');
  const [authUser, setAuthUser] = useState(null);
  const [authError, setAuthError] = useState('');
  const [demoAccounts, setDemoAccounts] = useState([]);
  const [summary, setSummary] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [lookups, setLookups] = useState(emptyLookups);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [navOpen, setNavOpen] = useState(false);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notificationError, setNotificationError] = useState('');
  const [assignmentToast, setAssignmentToast] = useState(null);
  const [ticketFilter, setTicketFilter] = useState({});
  const [filters, setFilters] = useState({});
  const [dateRange, setDateRange] = useState('all');
  useEffect(() => {
    let active = true;
    const checkSession = async () => {
      try {
        const setup = await api.authSetupStatus();
        if (!active) return;
        setDemoAccounts(setup.demoAccounts || []);
        if (setup.setupRequired) {
          setAuthError('No administrator account exists yet. Set ADMIN_EMAIL and ADMIN_PASSWORD on the backend, then restart it.');
          setAuthState('login');
          return;
        }
        const user = await api.me();
        if (!active) return;
        setAuthUser(user);
        setAuthState('authenticated');
      } catch (requestError) {
        if (!active) return;
        setAuthError(requestError.status === 401 ? '' : requestError.message);
        setAuthState('login');
      }
    };
    checkSession();
    return () => { active = false; };
  }, []);
  const latestLoad = useRef(0);
  const loadData = useCallback(async () => {
    if (!authUser) return;
    const load = ++latestLoad.current;
    setLoading(true);
    setError('');
    try {
      const [dashboard, ticketRows, lookupData] = await Promise.all([
        api.dashboard(filters),
        api.tickets({ ...filters, search }),
        api.lookups()
      ]);
      if (load !== latestLoad.current) return;
      setSummary(dashboard);
      setTickets(ticketRows);
      setLookups({ ...emptyLookups, ...lookupData });
    } catch (requestError) {
      if (load !== latestLoad.current) return;
      if (requestError.status === 401) {
        setAuthUser(null);
        setAuthState('login');
        setAuthError(requestError.message);
      } else {
        setError(requestError.message);
      }
    } finally {
      if (load === latestLoad.current) setLoading(false);
    }
  }, [authUser, filters, search]);
  useEffect(() => { if (authUser) loadData(); }, [authUser, loadData]);
  useEffect(() => {
    if (!authUser) {
      setNotifications([]);
      setUnreadNotificationCount(0);
      setNotificationOpen(false);
      setAssignmentToast(null);
      return undefined;
    }
    let active = true;
    let initialized = false;
    let refreshing = false;
    let seenIds = new Set();
    let toastTimer;
    const refreshNotifications = async () => {
      if (refreshing) return;
      refreshing = true;
      try {
        const result = await api.notifications();
        if (!active) return;
        if (initialized) {
          const newest = result.items.find((item) => !seenIds.has(item.id) && !item.readAt);
          if (newest) {
            setAssignmentToast(newest);
            clearTimeout(toastTimer);
            toastTimer = setTimeout(() => setAssignmentToast(null), 7000);
          }
        }
        seenIds = new Set(result.items.map((item) => item.id));
        initialized = true;
        setNotifications(result.items);
        setUnreadNotificationCount(result.unreadCount);
        setNotificationError('');
      } catch (requestError) {
        if (!active) return;
        if (requestError.status === 401) {
          setAuthUser(null);
          setAuthState('login');
          setAuthError(requestError.message);
        } else {
          setNotificationError(requestError.message);
        }
      } finally {
        refreshing = false;
      }
    };
    refreshNotifications();
    const interval = setInterval(refreshNotifications, 5000);
    return () => {
      active = false;
      clearInterval(interval);
      clearTimeout(toastTimer);
    };
  }, [authUser?.id]);
  const globalSearch = useMemo(() => search.trim(), [search]);
  const updateStatus = async (ticket, status) => {
    try {
      let reason = '';
      if (['On Hold', 'Pending Information', 'Cancelled'].includes(status)) {
        reason = window.prompt(`Enter a reason for setting this ticket to ${status}:`) || '';
        if (!reason.trim()) return;
      }
      const actualDate = status === 'Resolved' ? indiaDate() : undefined;
      await api.updateStatus(ticket.id, status, actualDate, reason);
      await loadData();
    } catch (requestError) {
      setError(requestError.message);
    }
  };
  const markDone = async (ticket) => {
    if (!window.confirm(`Mark ${ticket.ticket_number} (${ticket.project}) as done today?`)) return;
    try {
      await api.markDone(ticket.id);
      await loadData();
    } catch (requestError) {
      setError(requestError.message);
    }
  };
  const refreshLookups = async () => { setLookups({ ...emptyLookups, ...await api.lookups() }); };
  const handleCreate = async () => { await loadData(); };
  const openNotification = async (item) => {
    try {
      if (!item.readAt) {
        await api.readNotification(item.id);
        setNotifications((current) => current.map((notification) =>
          notification.id === item.id ? { ...notification, readAt: new Date().toISOString() } : notification
        ));
        setUnreadNotificationCount((count) => Math.max(0, count - 1));
      }
      setNotificationOpen(false);
      setAssignmentToast(null);
      setSearch(item.ticketNumber);
      navigate('/tickets');
    } catch (requestError) {
      setNotificationError(requestError.message);
    }
  };
  const chooseFilter = (status = '', project = '', employee = '', urgency = '') => {
    setTicketFilter({ status, project, employee, urgency });
    navigate('/tickets');
  };
  const changeDateRange = (days) => {
    if (!days || days === 'all') {
      setDateRange('all');
      setFilters({});
      return;
    }
    setDateRange(days);
    setFilters({ from: indiaDate(Number(days)), to: indiaDate() });
  };
  const handleAuthenticated = (user) => {
    setAuthUser(user);
    setAuthError('');
    setError('');
    setAuthState('authenticated');
  };
  const handleLogout = async () => {
    try {
      await api.logout();
    } catch (requestError) {
      setAuthError(requestError.message);
    } finally {
      setAuthUser(null);
      setSummary(null);
      setTickets([]);
      setAuthState('login');
    }
  };
  if (authState === 'checking') return <div className="auth-page"><div className="loading-state">Checking your sign-in…</div></div>;
  if (authState !== 'authenticated' || !authUser) {
    return <AuthPage initialError={authError}
      onAuthenticated={handleAuthenticated} demoAccounts={demoAccounts} />;
  }
  const mayMarkDone = ['Administrator', 'Assigned Employee'].includes(authUser.role);
  const mayUpdateStatus = ['Administrator', 'PC Accountable', 'Assigned Employee'].includes(authUser.role);
  return (
    <div className="app-shell">
      <Sidebar open={navOpen} collapsed={navCollapsed} closeMenu={() => setNavOpen(false)} user={authUser} />
      <main className={`main-area${navCollapsed ? ' main-area-collapsed' : ''}`}>
        <Header search={search} setSearch={setSearch} onMenu={() => setNavOpen(true)}
          onToggleSidebar={() => setNavCollapsed((collapsed) => !collapsed)}
          sidebarCollapsed={navCollapsed} user={authUser} onLogout={handleLogout}
          notifications={notifications} unreadNotificationCount={unreadNotificationCount}
          notificationOpen={notificationOpen} onToggleNotifications={() => setNotificationOpen((open) => !open)}
          onSelectNotification={openNotification} notificationError={notificationError}
          assignmentToast={assignmentToast} onDismissAssignmentToast={() => setAssignmentToast(null)} />
        {error && <div className="global-error"><AlertCircle size={17} /><span>{error}</span><button onClick={() => setError('')} aria-label="Dismiss error"><X size={16} /></button></div>}
        <Routes>
          <Route path="/" element={<Dashboard summary={summary} loading={loading} onFilter={chooseFilter} onRangeChange={changeDateRange} dateRange={dateRange} />} />
          <Route path="/tickets" element={<TicketsPage title="Help Ticket Management" onDone={mayMarkDone ? markDone : null} tickets={tickets} loading={loading} search={globalSearch} setSearch={setSearch} filter={ticketFilter} setFilter={setTicketFilter} onStatusChange={mayUpdateStatus ? updateStatus : null} user={authUser} lookups={lookups} />} />
          <Route path="/new-ticket" element={allowRole(authUser, ['Administrator', 'PC Accountable', 'Ticket Creator'], lookups.urgencies.length ? <NewTicket lookups={lookups} onCreate={handleCreate} /> : <div className="loading-state">Loading form…</div>)} />
          <Route path="/assigned" element={allowRole(authUser, ['Administrator', 'Assigned Employee'], <TicketsPage title="My Assigned Tickets" onDone={mayMarkDone ? markDone : null} tickets={tickets} loading={loading} search={globalSearch} setSearch={setSearch} filter={ticketFilter} setFilter={setTicketFilter} onStatusChange={mayUpdateStatus ? updateStatus : null} user={authUser} lookups={lookups} />)} />
          <Route path="/projects" element={allowRole(authUser, ['Administrator', 'Management', 'PC Accountable'], <InsightsPage title="Project-wise Tickets" icon={BriefcaseBusiness} summary={summary || emptySummary} />)} />
          <Route path="/performance" element={allowRole(authUser, ['Administrator', 'Management'], <EmployeePerformancePage summary={summary || emptySummary} />)} />
          <Route path="/departments" element={allowRole(authUser, ['Administrator', 'Management'], <DepartmentReportsPage summary={summary || emptySummary} />)} />
          <Route path="/analytics" element={allowRole(authUser, ['Administrator', 'Management', 'PC Accountable'], <InsightsPage title="Ticket Analytics" icon={Activity} summary={summary || emptySummary} />)} />
          <Route path="/settings" element={allowRole(authUser, ['Administrator'], <MasterSettings onChanged={refreshLookups} />)} />
          <Route path="/users" element={allowRole(authUser, ['Administrator'], <UsersPage />)} />
          <Route path="/audit" element={allowRole(authUser, ['Administrator'], <ComingSoon title="Audit Logs" icon={ShieldCheck} />)} />
          <Route path="*" element={<AccessDenied />} />
        </Routes>
        <footer className="app-footer">Vishal Technopower <span>•</span> Help Ticket Management <span>•</span> Development environment</footer>
      </main>
    </div>
  );
}

const emptyLookups = { projects: [], employees: [], departments: [], sources: [], urgencies: [], categories: [], statuses: [], priorityDays: {} };
const emptySummary = {
  projectMetrics: [], employeeMetrics: [], departmentMetrics: []
};
