import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Calendar, Clock, MapPin, AlertTriangle, Briefcase, Search } from 'lucide-react';
import './AvailableJobs.css';

const CATEGORIES = ['All','plumbing','electrical','cleaning','ac_repair','painting','carpentry'];
const PRIORITY_CONFIG = {
  normal:   { label:'Normal',    cls:'badge-normal',    color:'#168BEE' },
  high:     { label:'High',      cls:'badge-assigned',  color:'#f59e0b' },
  critical: { label:'Emergency', cls:'badge-emergency', color:'#ef4444' },
};

const AvailableJobs = () => {
  const [jobs, setJobs]           = useState([]);
  const [loading, setLoading]     = useState(true);
  const [filter, setFilter]       = useState('All');
  const [search, setSearch]       = useState('');
  const [accepting, setAccepting] = useState(null);
  const [confirm, setConfirm]     = useState(null);
  const [toast, setToast]         = useState(null);
  const [error, setError]         = useState('');

  useEffect(() => { fetchJobs(); }, []);

  const fetchJobs = async () => {
    try {
      const res = await axios.get('/api/providers/available-jobs');
      setJobs(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load jobs');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const confirmAccept = async () => {
    setAccepting(confirm._id || confirm.id);
    try {
      await axios.post(`/api/bookings/${confirm._id || confirm.id}/accept`);
      setJobs(j => j.filter(x => (x._id || x.id) !== (confirm._id || confirm.id)));
      showToast('🎉 Job accepted successfully!');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to accept job', 'error');
    } finally {
      setAccepting(null);
      setConfirm(null);
    }
  };

  const filtered = jobs.filter(j => {
    const matchCat = filter === 'All' || j.serviceCategory === filter;
    const matchSearch = !search ||
      (j.serviceDescription || j.description || '').toLowerCase().includes(search.toLowerCase()) ||
      (j.serviceAddress || '').toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  if (loading) return <div className="loading">Loading available jobs...</div>;

  return (
    <div>
      {toast && (
        <div style={{
          position:'fixed', top:'24px', right:'24px', zIndex:9999,
          padding:'16px 24px', borderRadius:'14px',
          background:toast.type === 'success' ? '#f0fdf4' : '#fef2f2',
          border:`1px solid ${toast.type === 'success' ? '#86efac' : '#fca5a5'}`,
          color:toast.type === 'success' ? '#166534' : '#991b1b',
          fontWeight:'700', fontSize:'0.9rem', boxShadow:'var(--shadow-lg)'
        }}>{toast.msg}</div>
      )}

      {confirm && (
        <div style={{ position:'fixed', inset:0, background:'rgba(16,42,86,0.5)', backdropFilter:'blur(4px)', zIndex:9000, display:'flex', alignItems:'center', justifyContent:'center', padding:'20px' }}>
          <div style={{ background:'var(--white)', borderRadius:'20px', padding:'32px', maxWidth:'420px', width:'100%', boxShadow:'var(--shadow-lg)' }}>
            <div style={{ textAlign:'center', marginBottom:'24px' }}>
              <div style={{ width:'56px', height:'56px', borderRadius:'50%', background:'#eff6ff', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 16px' }}>
                <Briefcase size={24} color="var(--blue)"/>
              </div>
              <h3 style={{ fontSize:'1.2rem', fontWeight:'800', color:'var(--text)', marginBottom:'8px' }}>Accept This Job?</h3>
              <p style={{ color:'var(--muted)', fontSize:'0.9rem' }}>
                <strong>{confirm.serviceCategory?.replace('_',' ').toUpperCase()}</strong> — {confirm.serviceAddress}
              </p>
            </div>
            <div style={{ display:'flex', gap:'12px' }}>
              <button className="btn-secondary" style={{ flex:1 }} onClick={() => setConfirm(null)}>Cancel</button>
              <button className="btn-primary" style={{ flex:1 }} onClick={confirmAccept}
                disabled={accepting === (confirm._id || confirm.id)}>
                {accepting === (confirm._id || confirm.id) ? 'Accepting...' : 'Confirm Accept'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="page-header">
        <h1>Available Jobs</h1>
        <p>Browse and accept service requests from customers</p>
      </div>

      {error && <div className="error" style={{ marginBottom:'16px' }}>{error}</div>}

      <div style={{ display:'flex', gap:'12px', marginBottom:'24px', flexWrap:'wrap', alignItems:'center' }}>
        <div style={{ position:'relative', flex:'1', minWidth:'200px' }}>
          <Search size={16} style={{ position:'absolute', left:'14px', top:'50%', transform:'translateY(-50%)', color:'var(--muted)' }}/>
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by description or location..."
            style={{ width:'100%', padding:'11px 14px 11px 40px', border:'2px solid var(--border)', borderRadius:'var(--radius-sm)', fontFamily:'inherit', fontSize:'0.9rem', background:'var(--white)', color:'var(--text)', outline:'none' }}
            onFocus={e => e.target.style.borderColor='var(--blue)'}
            onBlur={e => e.target.style.borderColor='var(--border)'}
          />
        </div>
        <div style={{ display:'flex', gap:'8px', flexWrap:'wrap' }}>
          {CATEGORIES.map(cat => (
            <button key={cat} onClick={() => setFilter(cat)}
              style={{ padding:'9px 16px', borderRadius:'20px', border:'2px solid',
                borderColor:filter === cat ? 'var(--blue)' : 'var(--border)',
                background:filter === cat ? 'var(--blue-light)' : 'var(--white)',
                color:filter === cat ? 'var(--blue)' : 'var(--muted)',
                fontFamily:'inherit', fontSize:'0.82rem', fontWeight:'700', cursor:'pointer', textTransform:'capitalize' }}>
              {cat === 'All' ? 'All Jobs' : cat.replace('_',' ')}
            </button>
          ))}
        </div>
      </div>

      <div style={{ marginBottom:'16px', fontSize:'0.88rem', color:'var(--muted)', fontWeight:'600' }}>
        Showing {filtered.length} job{filtered.length !== 1 ? 's' : ''}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state section-card">
          <Briefcase size={40} color="var(--muted)"/>
          <p>No jobs available matching your filters</p>
          <button className="btn-secondary" onClick={() => { setFilter('All'); setSearch(''); }}>Clear Filters</button>
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:'16px' }}>
          {filtered.map(job => {
            const jobId = job._id || job.id;
            const pc = PRIORITY_CONFIG[job.priority] || PRIORITY_CONFIG.normal;
            return (
              <div key={jobId} style={{
                background:'var(--white)', borderRadius:'var(--radius-md)',
                border:`1px solid ${job.isEmergency ? '#fca5a5' : 'var(--border)'}`,
                padding:'24px', boxShadow:'var(--shadow-sm)', transition:'all 0.25s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.boxShadow='var(--shadow-blue)'; e.currentTarget.style.transform='translateY(-2px)'; }}
              onMouseLeave={e => { e.currentTarget.style.boxShadow='var(--shadow-sm)'; e.currentTarget.style.transform='translateY(0)'; }}>

                <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:'16px', gap:'12px' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:'14px' }}>
                    <div style={{ width:'48px', height:'48px', borderRadius:'12px',
                      background:job.isEmergency ? '#fef2f2' : 'var(--blue-light)',
                      display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                      {job.isEmergency ? <AlertTriangle size={22} color="#ef4444"/> : <Briefcase size={22} color="var(--blue)"/>}
                    </div>
                    <div>
                      <h3 style={{ fontSize:'1rem', fontWeight:'800', color:'var(--text)', marginBottom:'4px' }}>
                        {job.serviceCategory?.replace('_',' ').toUpperCase()}
                      </h3>
                      <div style={{ display:'flex', gap:'8px', flexWrap:'wrap' }}>
                        <span className={`badge ${pc.cls}`}>{pc.label}</span>
                        {job.isEmergency && <span className="badge badge-emergency">🚨 Emergency</span>}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign:'right', flexShrink:0 }}>
                    <div style={{ fontSize:'1.4rem', fontWeight:'800', color:'var(--text)' }}>₹{job.totalPrice}</div>
                    {job.emergencyFee > 0 && <div style={{ fontSize:'0.75rem', color:'#ef4444', fontWeight:'600' }}>+₹{job.emergencyFee} emergency fee</div>}
                  </div>
                </div>

                <p style={{ fontSize:'0.9rem', color:'var(--muted)', marginBottom:'16px', lineHeight:'1.6' }}>
                  {job.serviceDescription || job.description}
                </p>

                <div style={{ display:'flex', flexWrap:'wrap', gap:'16px', marginBottom:'20px' }}>
                  <div className="detail-item"><Calendar size={14}/><span>{job.scheduledDate ? new Date(job.scheduledDate).toLocaleDateString() : 'ASAP'}</span></div>
                  <div className="detail-item"><Clock size={14}/><span>{job.timeSlot}</span></div>
                  <div className="detail-item"><MapPin size={14}/><span>{job.serviceAddress}</span></div>
                </div>

                <div style={{ display:'flex', gap:'12px', justifyContent:'flex-end' }}>
                  <button className="btn-primary" onClick={() => setConfirm(job)}
                    disabled={accepting === jobId} style={{ padding:'10px 24px', fontSize:'0.9rem' }}>
                    {accepting === jobId ? 'Accepting...' : '✓ Accept Job'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AvailableJobs;
