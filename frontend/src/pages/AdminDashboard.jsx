import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  UserPlus,
  AlertCircle,
  BarChart3,
  DollarSign,
  Database
} from 'lucide-react';
import { adminApi } from '../api/api.js';

const NavItem = ({ icon, label, active = false, to, onClick }) => {
  const className = `flex items-center gap-4 cursor-pointer p-4 rounded-2xl transition ${
    active ? 'bg-flex-blue text-white' : 'text-gray-500 hover:bg-gray-900 hover:text-white'
  }`;
  const content = (
    <>
      {icon}
      <span className="font-bold">{label}</span>
    </>
  );
  if (to) return <Link to={to} className={className}>{content}</Link>;
  return <div role="button" tabIndex={0} onClick={onClick} onKeyDown={(e) => e.key === 'Enter' && onClick?.()} className={className}>{content}</div>;
};

const AdminStat = ({ label, value, icon }) => (
  <div className="bg-flex-card p-6 rounded-[2rem] border border-gray-800 flex items-center gap-5">
    <div className="p-4 bg-black rounded-2xl">{icon}</div>
    <div>
      <h3 className="text-gray-400 text-sm font-bold uppercase tracking-wider">{label}</h3>
      <p className="text-2xl font-black mt-1">{value}</p>
    </div>
  </div>
);

const ApprovalItem = ({ name, cert, date }) => (
  <div className="flex flex-wrap items-center justify-between gap-4 p-5 bg-black rounded-2xl border border-gray-800">
    <div>
      <p className="font-bold text-lg">{name}</p>
      <p className="text-sm text-gray-500">{cert}</p>
      <p className="text-xs text-flex-blue mt-1">Requested: {date}</p>
    </div>
    <div className="flex gap-2">
      <button
        type="button"
        className="bg-green-600/20 text-green-500 px-4 py-2 rounded-xl font-bold hover:bg-green-600 hover:text-white transition"
      >
        Approve
      </button>
      <button
        type="button"
        className="bg-red-600/20 text-red-500 px-4 py-2 rounded-xl font-bold hover:bg-red-600 hover:text-white transition"
      >
        Reject
      </button>
    </div>
  </div>
);

const ROLES = ['client', 'coach', 'gym_owner', 'admin'];

const AdminDashboard = () => {
  const [tab, setTab] = useState('overview');
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [dbStats, setDbStats] = useState(null);
  const [plans, setPlans] = useState([]);
  const [dbLoading, setDbLoading] = useState(false);

  useEffect(() => {
    if (tab === 'users') {
      setUsersLoading(true);
      setUsersError('');
      adminApi.listUsers().then((list) => {
        setUsers(Array.isArray(list) ? list : []);
      }).catch((e) => {
        setUsersError(e.message || 'Failed to load users');
        setUsers([]);
      }).finally(() => setUsersLoading(false));
    }
  }, [tab]);

  useEffect(() => {
    if (tab === 'database') {
      setDbLoading(true);
      Promise.all([adminApi.getDbStats(), adminApi.getPlans()])
        .then(([stats, plansList]) => {
          setDbStats(stats || {});
          setPlans(Array.isArray(plansList) ? plansList : []);
        })
        .catch(() => {
          setDbStats(null);
          setPlans([]);
        })
        .finally(() => setDbLoading(false));
    }
  }, [tab]);

  const handleRoleChange = (userId, newRole) => {
    setUpdatingId(userId);
    adminApi.updateUserRole(userId, newRole).then((updated) => {
      setUsers((prev) => prev.map((u) => (u._id === userId ? { ...u, role: updated.role } : u)));
    }).catch(() => {}).finally(() => setUpdatingId(null));
  };

  return (
    <div className="flex min-h-screen bg-flex-dark text-white font-sans">
      <aside className="w-64 bg-black border-r border-gray-800 p-6 flex flex-col shrink-0">
        <Link
          to="/"
          className="text-xl font-black text-flex-blue mb-10 italic underline decoration-white hover:opacity-90"
        >
          ADMIN PANEL
        </Link>
        <nav className="space-y-2">
          <NavItem icon={<BarChart3 size={20} />} label="Platform Overview" active={tab === 'overview'} onClick={() => setTab('overview')} />
          <NavItem icon={<ShieldCheck size={20} />} label="Approve Coaches" onClick={() => setTab('coaches')} />
          <NavItem icon={<UserPlus size={20} />} label="User Management" active={tab === 'users'} onClick={() => setTab('users')} />
          <NavItem icon={<Database size={20} />} label="Database (MongoDB)" active={tab === 'database'} onClick={() => setTab('database')} />
          <NavItem icon={<AlertCircle size={20} />} label="System Logs" onClick={() => setTab('logs')} />
        </nav>
      </aside>

      <main className="flex-1 p-8 overflow-y-auto">
        <h1 className="text-3xl font-bold mb-8">System Administration</h1>

        {tab === 'overview' && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-10">
              <AdminStat label="Total Revenue" value="150,000 EGP" icon={<DollarSign className="w-6 h-6 text-green-500" />} />
              <AdminStat label="Active Users" value={users.length || '1,240'} icon={<UserPlus className="w-6 h-6 text-blue-500" />} />
              <AdminStat label="New Coaches" value="12" icon={<ShieldCheck className="w-6 h-6 text-purple-500" />} />
              <AdminStat label="Reported Issues" value="2" icon={<AlertCircle className="w-6 h-6 text-red-500" />} />
            </div>
            <div className="bg-flex-card border border-gray-800 rounded-[2.5rem] p-8">
              <h2 className="text-xl font-bold mb-6">Pending Coach Registrations</h2>
              <div className="space-y-4">
                <ApprovalItem name="Dr. Mohamed Mostafa" cert="PhD in Sports Science" date="2024-05-20" />
                <ApprovalItem name="Bassant Mohamed" cert="Certified CrossFit Trainer" date="2024-05-21" />
              </div>
            </div>
          </>
        )}

        {tab === 'users' && (
          <div className="bg-flex-card border border-gray-800 rounded-[2.5rem] p-8">
            <h2 className="text-xl font-bold mb-6">User Management — Roles & Permissions</h2>
            {usersError && <p className="text-amber-500 mb-4">{usersError}</p>}
            {usersLoading ? (
              <p className="text-gray-500">Loading users…</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-gray-800">
                      <th className="py-3 font-bold text-gray-400">Name</th>
                      <th className="py-3 font-bold text-gray-400">Email</th>
                      <th className="py-3 font-bold text-gray-400">Role</th>
                      <th className="py-3 font-bold text-gray-400">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u._id} className="border-b border-gray-800/50">
                        <td className="py-3">{u.name}</td>
                        <td className="py-3 text-gray-400">{u.email}</td>
                        <td className="py-3">
                          <select
                            value={u.role}
                            onChange={(e) => handleRoleChange(u._id, e.target.value)}
                            disabled={updatingId === u._id}
                            className="bg-black border border-gray-700 rounded-lg px-3 py-2 text-sm"
                          >
                            {ROLES.map((r) => (
                              <option key={r} value={r}>{r}</option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 text-gray-500 text-sm">{updatingId === u._id ? 'Updating…' : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'coaches' && (
          <div className="bg-flex-card border border-gray-800 rounded-[2.5rem] p-8">
            <h2 className="text-xl font-bold mb-6">Approve Coaches</h2>
            <div className="space-y-4">
              <ApprovalItem name="Dr. Mohamed Mostafa" cert="PhD in Sports Science" date="2024-05-20" />
              <ApprovalItem name="Bassant Mohamed" cert="Certified CrossFit Trainer" date="2024-05-21" />
            </div>
          </div>
        )}

        {tab === 'database' && (
          <div className="space-y-8">
            <div className="bg-flex-card border border-gray-800 rounded-[2.5rem] p-8">
              <h2 className="text-xl font-bold mb-6">Data in MongoDB (live from API)</h2>
              <p className="text-gray-500 text-sm mb-6">Counts and plans below are read from the database. Enter data via the app (Register, Dashboard, Coach, etc.) and refresh here to see it.</p>
              {dbLoading ? (
                <p className="text-gray-500">Loading…</p>
              ) : dbStats ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                  <AdminStat label="Users" value={String(dbStats.users ?? 0)} icon={<UserPlus className="w-6 h-6 text-blue-500" />} />
                  <AdminStat label="Workout Plans" value={String(dbStats.plans ?? 0)} icon={<BarChart3 className="w-6 h-6 text-green-500" />} />
                  <AdminStat label="Notifications" value={String(dbStats.notifications ?? 0)} icon={<AlertCircle className="w-6 h-6 text-amber-500" />} />
                  <AdminStat label="Progress Reports" value={String(dbStats.progressReports ?? 0)} icon={<Database className="w-6 h-6 text-purple-500" />} />
                </div>
              ) : (
                <p className="text-amber-500">Could not load DB stats. Ensure you are logged in as admin.</p>
              )}
              <h3 className="font-bold mb-4">Recent Workout Plans</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-gray-800">
                      <th className="py-2 font-bold text-gray-400">Client</th>
                      <th className="py-2 font-bold text-gray-400">Coach</th>
                      <th className="py-2 font-bold text-gray-400">Status</th>
                      <th className="py-2 font-bold text-gray-400">Updated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plans.slice(0, 20).map((p) => (
                      <tr key={p._id} className="border-b border-gray-800/50">
                        <td className="py-2">{p.clientId?.name || p.clientName || '—'}</td>
                        <td className="py-2 text-gray-400">{p.coachId?.name || '—'}</td>
                        <td className="py-2">{p.status}</td>
                        <td className="py-2 text-gray-500">{p.updatedAt ? new Date(p.updatedAt).toLocaleDateString() : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {plans.length === 0 && !dbLoading && <p className="text-gray-500 mt-4">No plans in database yet. Create one from Client Dashboard (Ask AI for plan) or run seed.</p>}
            </div>
          </div>
        )}

        {tab === 'logs' && (
          <div className="bg-flex-card border border-gray-800 rounded-[2.5rem] p-8">
            <h2 className="text-xl font-bold mb-6">System Logs</h2>
            <p className="text-gray-500">Logs view — integrate with your logging service.</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;
