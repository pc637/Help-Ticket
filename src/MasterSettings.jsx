import { useEffect, useRef, useState } from 'react';
import { Activity, AlertCircle, BriefcaseBusiness, ListChecks, Pencil, Plus, ShieldCheck, Ticket, Trash2, UsersRound, X } from 'lucide-react';
import { api } from './api.js';

const dayCount = (days) => `${days} day${days === 1 ? '' : 's'}`;
const description = { key: 'description', label: 'Description', maxLength: 300 };
const tabs = [
  {
    type: 'departments', label: 'Departments', one: 'department', icon: UsersRound, color: 'blue', card: true,
    note: 'Teams that receive tickets.',
    column: 'Department Head', value: (row) => row.head,
    fields: [{ key: 'head', label: 'Department head', maxLength: 100 }]
  },
  {
    type: 'projects', label: 'Projects', one: 'project', icon: BriefcaseBusiness, color: 'green', card: true,
    note: 'Projects offered on new tickets. A new project typed on a ticket is added here automatically.',
    column: 'Description', value: (row) => row.description, fields: [description]
  },
  {
    type: 'categories', label: 'Ticket Categories', one: 'category', icon: Ticket, color: 'orange', card: true,
    note: 'Kinds of problem. Add one and a Category field appears on Raise New Ticket.',
    column: 'Description', value: (row) => row.description, fields: [description]
  },
  {
    type: 'priorities', label: 'Priority & SLA', one: 'priority', icon: Activity, color: 'purple', card: true,
    note: 'Days allowed to finish a ticket. This sets the planned date on new tickets.',
    column: 'Time Allowed', value: (row) => dayCount(row.days),
    fields: [{ key: 'days', label: 'Days allowed', number: true }]
  },
  {
    type: 'statuses', label: 'Ticket Statuses', icon: ListChecks, color: 'blue', fixed: true,
    note: 'Steps a ticket goes through. Steps that every ticket needs are always on.',
    column: 'Meaning', value: (row) => row.description
  },
  {
    type: 'escalations', label: 'Escalation Rules', one: 'rule', icon: ShieldCheck, color: 'blue',
    note: 'Notify someone when a ticket is late. Each person is told once per ticket.',
    column: 'Rule', value: (row) => `${row.urgency || 'Any urgency'}, ${dayCount(row.days)} late → ${row.notify}`,
    fields: [
      { key: 'urgency', label: 'Urgency', options: 'priorities' },
      { key: 'days', label: 'Days late', number: true },
      { key: 'notify', label: 'Notify', options: ['PC Accountable', 'Assigned Employee', 'Management', 'Administrator'] }
    ]
  }
];

function SettingDialog({ tab, row, priorities, onClose, onSaved }) {
  const dialogRef = useRef(null);
  const [values, setValues] = useState(() => row || { name: '', days: tab.type === 'escalations' ? 1 : 7, notify: 'Administrator' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!dialogRef.current.open) dialogRef.current.showModal();
    // Start typing straight away instead of landing on the close button.
    dialogRef.current.querySelector('input, select')?.focus();
  }, []);
  const change = (key) => (event) => setValues({ ...values, [key]: event.target.value });
  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    const body = Object.fromEntries(tab.fields.map(({ key }) => [key, values[key] ?? '']));
    try {
      if (row) await api.updateSetting(tab.type, row.id, body);
      else await api.addSetting(tab.type, { ...body, name: values.name });
      await onSaved();
      dialogRef.current?.close();
    } catch (requestError) {
      setError(requestError.message);
      setSaving(false);
    }
  };
  return (
    <dialog ref={dialogRef} className="setting-dialog" aria-labelledby="setting-dialog-title" onClose={onClose}>
      <form onSubmit={save}>
        <header><h2 id="setting-dialog-title">{row ? `Edit ${row.name}` : `Add new ${tab.one}`}</h2>
          <button type="button" className="setting-icon-button" aria-label="Close" onClick={() => dialogRef.current.close()}><X size={18} /></button></header>
        {!row && <label className="form-field"><span>Name *</span><input required maxLength="100" value={values.name} onChange={change('name')} /></label>}
        {tab.fields.map(({ key, label, number, options, maxLength }) => (
          <label className="form-field" key={key}><span>{label}{number ? ' *' : ''}</span>
            {options
              ? <select value={values[key] || ''} onChange={change(key)}>
                {options === 'priorities' && <option value="">Any urgency</option>}
                {(options === 'priorities' ? priorities.map((item) => item.name) : options).map((option) => <option key={option}>{option}</option>)}
              </select>
              : <input type={number ? 'number' : 'text'} min={number ? 1 : undefined} max={number ? 365 : undefined}
                required={number} maxLength={maxLength} value={values[key] ?? ''} onChange={change(key)} />}
          </label>
        ))}
        {tab.type === 'escalations' && <p className="setting-hint">PC Accountable and Assigned Employee are the people named on the ticket. They need a user account with that role and the same name.</p>}
        {error && <div className="form-error"><AlertCircle size={16} />{error}</div>}
        <footer><button type="button" className="secondary-button" onClick={() => dialogRef.current.close()}>Cancel</button>
          <button className="setting-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button></footer>
      </form>
    </dialog>
  );
}

export function MasterSettings({ onChanged }) {
  const [data, setData] = useState(null);
  const [type, setType] = useState('departments');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [editing, setEditing] = useState(null);
  const tab = tabs.find((item) => item.type === type);

  useEffect(() => {
    let active = true;
    api.settings().then((result) => { if (active) setData(result); }).catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, []);
  const refresh = async () => {
    setData(await api.settings());
    await onChanged();
  };
  const openTab = (next) => {
    setType(next);
    setSearch('');
    setError('');
  };
  const run = async (row, action) => {
    setBusy(row.id);
    setError('');
    try {
      await action();
      await refresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy('');
    }
  };
  const remove = (row) => {
    if (window.confirm(`Delete “${row.name}”? This cannot be undone.`)) run(row, () => api.deleteSetting(type, row.id));
  };
  const onTabKey = (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = tabs[(tabs.indexOf(tab) + step + tabs.length) % tabs.length].type;
    openTab(next);
    document.getElementById(`setting-tab-${next}`)?.focus();
  };

  const rows = data?.[type] || [];
  const term = search.trim().toLowerCase();
  const shown = term ? rows.filter((row) => `${row.name} ${tab.value(row) || ''}`.toLowerCase().includes(term)) : rows;
  return (
    <div className="page-content settings-page">
      <div className="settings-title"><h1>Master Settings</h1><p>Manage the lists used while raising and assigning tickets.</p></div>
      <div className="settings-cards">
        {tabs.filter((item) => item.card).map(({ type: cardType, label, icon: Icon, color }) => (
          <button type="button" key={cardType} className="settings-card" onClick={() => openTab(cardType)}>
            <span className={`settings-card-icon ${color}`}><Icon size={21} /></span>
            <span><b>{data ? data[cardType].filter((row) => row.active).length : '–'}</b><small>{label}</small></span>
          </button>
        ))}
      </div>
      <section className="settings-panel">
        <div className="settings-tabs" role="tablist" aria-label="Settings" onKeyDown={onTabKey}>
          {tabs.map(({ type: tabType, label, icon: Icon }) => (
            <button type="button" role="tab" key={tabType} id={`setting-tab-${tabType}`} aria-selected={tabType === type} aria-controls="setting-panel"
              tabIndex={tabType === type ? 0 : -1} onClick={() => openTab(tabType)}><Icon size={16} />{label}</button>
          ))}
        </div>
        <div className="settings-body" role="tabpanel" id="setting-panel" aria-labelledby={`setting-tab-${type}`}>
          <div className="settings-toolbar">
            <div><h2>{tab.label}</h2><p>{tab.note}</p></div>
            <input type="search" aria-label={`Search ${tab.label}`} placeholder="Search..." value={search} onChange={(event) => setSearch(event.target.value)} />
            {!tab.fixed && <button type="button" className="setting-primary" disabled={!data} onClick={() => setEditing({})}><Plus size={16} />Add New</button>}
          </div>
          {error && <div className="form-error settings-error" role="alert"><AlertCircle size={16} />{error}</div>}
          {!data ? !error && <div className="loading-state">Loading settings…</div>
            : !shown.length ? <div className="settings-empty"><b>{term ? 'Nothing matches your search' : `No ${tab.label.toLowerCase()} yet`}</b>{!term && <span>Press Add New to create the first one.</span>}</div>
              : <div className="settings-table"><table>
                <thead><tr><th>Name</th><th>{tab.column}</th><th>Status</th><th>Active</th>{!tab.fixed && <th><span className="sr-only">Actions</span></th>}</tr></thead>
                <tbody>{shown.map((row) => (
                  <tr key={row.id}>
                    <td><span className="setting-name"><i aria-hidden="true">{row.name[0].toUpperCase()}</i><b>{row.name}</b></span></td>
                    <td className="setting-value">{tab.value(row) || <em>Not set</em>}</td>
                    <td><span className={`setting-status${row.active ? ' on' : ''}`}>{row.active ? 'Active' : 'Inactive'}</span></td>
                    <td>{row.required ? <span className="setting-always">Always on</span>
                      : <button type="button" role="switch" aria-checked={row.active} aria-label={`${row.name} active`} className="setting-switch" disabled={busy === row.id}
                        onClick={() => run(row, () => api.updateSetting(type, row.id, { active: !row.active }))}><i /></button>}</td>
                    {!tab.fixed && <td><span className="setting-actions">
                      <button type="button" className="setting-icon-button" aria-label={`Edit ${row.name}`} title="Edit" onClick={() => setEditing(row)}><Pencil size={15} /></button>
                      {!row.built_in && <button type="button" className="setting-icon-button" aria-label={`Delete ${row.name}`} title="Delete" disabled={busy === row.id} onClick={() => remove(row)}><Trash2 size={15} /></button>}
                    </span></td>}
                  </tr>
                ))}</tbody>
              </table></div>}
        </div>
      </section>
      {editing && <SettingDialog key={editing.id || 'new'} tab={tab} row={editing.id ? editing : null} priorities={data.priorities}
        onClose={() => setEditing(null)} onSaved={refresh} />}
    </div>
  );
}
