import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import BottomNav from '../components/BottomNav';

export default function WorkerProfile() {
  const { type, id } = useParams();
  const navigate = useNavigate();
  const { t, lang } = useLanguage();
  const { user: currentUser } = useAuth();

  const [provider, setProvider] = useState(null);
  const [videos, setVideos] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    fetchProfile();
    fetchVideos();
    fetchReviews();
  }, [id, type]);

  const fetchProfile = async () => {
    try {
      const endpoint = type === 'labour' ? `/labours/${id}` : `/cars/${id}`;
      const { data } = await api.get(endpoint);
      setProvider(data);
    } catch (err) {
      toast.error('Failed to load profile');
      navigate(-1);
    } finally {
      if (videos.length === 0) setLoading(false);
    }
  };

  const fetchVideos = async () => {
    try {
      const { data } = await api.get(`/videos?uploaderId=${id}`);
      setVideos(data.data || []);
    } catch (err) {
      console.error('Failed to load videos', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchReviews = async () => {
    try {
      const endpoint = type === 'labour' ? `/labour/${id}/reviews` : `/car/${id}/reviews`;
      const { data } = await api.get(endpoint);
      setReviews(data.data ?? data);
    } catch {}
  };

  const handleBook = async () => {
    if (!currentUser) {
      toast.error(t('loginToBook'));
      navigate('/login');
      return;
    }
    setBooking(true);
    try {
      await api.post('/booking', {
        providerId: id,
        providerType: type === 'labour' ? 'labour' : 'car'
      });
      toast.success('Booking requested successfully!');
      navigate('/dashboard', { state: { openTab: 'bookings' } });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Booking failed');
    } finally {
      setBooking(false);
    }
  };

  if (loading) return (
    <div style={S.center}>
      <div className="spinner" />
    </div>
  );

  if (!provider) return null;

  const profile = provider;
  const owner = profile.userId || {};

  return (
    <div style={S.page}>
      {/* Header */}
      <div style={S.header}>
        <button onClick={() => navigate(-1)} style={S.backBtn}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
        </button>
        <h1 style={S.headerTitle}>{type === 'labour' ? 'Worker Profile' : 'Car Profile'}</h1>
      </div>

      <div style={S.container}>
        {/* Profile Card */}
        <div style={S.profileCard}>
          <div style={S.hero}>
            {profile.profileImage || owner.avatar ? (
              <img src={profile.profileImage || owner.avatar} alt={owner.name} style={S.avatar} />
            ) : (
              <div style={S.avatarFallback}>{owner.name?.[0]?.toUpperCase()}</div>
            )}
            <div style={S.heroMeta}>
              <h2 style={S.name}>{owner.name}</h2>
              <p style={S.roleBadge}>
                {type === 'labour' ? '👷 Professional Worker' : '🚗 Car Service Provider'}
              </p>
              <p style={S.location}>📍 {owner.city || profile.city || 'Location not set'}</p>
            </div>
          </div>

          <div style={S.statsRow}>
            <div style={S.statItem}>
              <span style={S.statValue}>{profile.rating?.toFixed(1) || '0.0'} ⭐</span>
              <span style={S.statLabel}>Rating</span>
            </div>
            <div style={S.statItem}>
              <span style={S.statValue}>{profile.bookingCount || 0}</span>
              <span style={S.statLabel}>Bookings</span>
            </div>
            <div style={S.statItem}>
              <span style={S.statValue}>{profile.experience || 0} yrs</span>
              <span style={S.statLabel}>Exp.</span>
            </div>
          </div>

          {profile.skills && profile.skills.length > 0 && (
            <div style={S.skillsSection}>
              <p style={S.sectionLabel}>Expertise & Skills</p>
              <div style={S.skillChips}>
                {profile.skills.map(skill => (
                  <span key={skill} style={S.skillChip}>{skill}</span>
                ))}
              </div>
            </div>
          )}

          <button onClick={handleBook} disabled={booking} style={S.bookBtn}>
            {booking ? 'Processing...' : '📅 Book Service Now'}
          </button>
        </div>

        {/* Videos Section */}
        {videos.length > 0 && (
          <div style={S.section}>
            <div style={S.sectionHeader}>
              <h3 style={S.sectionTitle}>Work Videos ({videos.length})</h3>
              <p style={S.sectionSubtitle}>Watch how {owner.name} performs their work</p>
            </div>
            <div style={S.videoGrid}>
              {videos.map(video => (
                <div key={video._id} style={S.videoCard} onClick={() => navigate('/reels', { state: { videoId: video.videoId } })}>
                  <img src={`https://img.youtube.com/vi/${video.videoId}/mqdefault.jpg`} alt={video.title} style={S.videoThumb} />
                  <div style={S.videoOverlay}>
                    <span style={S.playIcon}>▶</span>
                  </div>
                  {video.title && <p style={S.videoTitle}>{video.title}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Reviews Section */}
        <div style={S.section}>
          <h3 style={S.sectionTitle}>Customer Reviews ({reviews.length})</h3>
          {reviews.length === 0 ? (
            <p style={S.emptyMsg}>No reviews yet for this worker.</p>
          ) : (
            <div style={S.reviewsList}>
              {reviews.slice(0, 5).map((r, i) => (
                <div key={i} style={S.reviewCard}>
                  <div style={S.reviewHeader}>
                    <span style={S.reviewUser}>{r.userId?.name}</span>
                    <span style={S.reviewStars}>{'⭐'.repeat(r.review?.rating || 0)}</span>
                  </div>
                  <p style={S.reviewText}>{r.review?.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div style={{ height: '80px' }} />
      <BottomNav />
    </div>
  );
}

const S = {
  page: { background: '#F8FAFC', minHeight: '100vh', color: '#0F172A' },
  center: { display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' },
  header: {
    padding: '16px', display: 'flex', alignItems: 'center', gap: '16px',
    background: 'white', borderBottom: '1px solid #E2E8F0', position: 'sticky', top: 0, zIndex: 10
  },
  backBtn: {
    background: '#F1F5F9', border: 'none', borderRadius: '50%', width: '40px', height: '40px',
    display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#64748B'
  },
  headerTitle: { fontSize: '18px', fontWeight: '800', margin: 0 },
  container: { padding: '16px', maxWidth: '600px', margin: '0 auto' },
  profileCard: {
    background: 'white', borderRadius: '24px', padding: '24px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.05)', marginBottom: '24px'
  },
  hero: { display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '24px' },
  avatar: { width: '80px', height: '80px', borderRadius: '50%', objectFit: 'cover', border: '3px solid #EEF2FF' },
  avatarFallback: {
    width: '80px', height: '80px', borderRadius: '50%', background: 'linear-gradient(135deg, #4F46E5, #818CF8)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '32px', fontWeight: '800'
  },
  heroMeta: { flex: 1 },
  name: { fontSize: '24px', fontWeight: '900', margin: '0 0 4px', letterSpacing: '-0.5px' },
  roleBadge: { fontSize: '12px', fontWeight: '700', color: '#4F46E5', background: '#EEF2FF', padding: '4px 12px', borderRadius: '20px', display: 'inline-block', marginBottom: '6px' },
  location: { fontSize: '14px', color: '#64748B', margin: 0, fontWeight: '500' },
  statsRow: { display: 'flex', justifyContent: 'space-between', padding: '16px 0', borderTop: '1px solid #F1F5F9', borderBottom: '1px solid #F1F5F9', marginBottom: '20px' },
  statItem: { textAlign: 'center', flex: 1 },
  statValue: { display: 'block', fontSize: '18px', fontWeight: '800', color: '#1E3A8A' },
  statLabel: { fontSize: '12px', color: '#94A3B8', fontWeight: '600', textTransform: 'uppercase' },
  skillsSection: { marginBottom: '24px' },
  sectionLabel: { fontSize: '13px', fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase', marginBottom: '10px' },
  skillChips: { display: 'flex', flexWrap: 'wrap', gap: '8px' },
  skillChip: { background: '#F1F5F9', color: '#475569', padding: '6px 14px', borderRadius: '12px', fontSize: '13px', fontWeight: '600' },
  bookBtn: {
    width: '100%', padding: '16px', borderRadius: '16px', background: 'linear-gradient(135deg, #F97316, #EA580C)',
    color: 'white', border: 'none', fontSize: '16px', fontWeight: '800', cursor: 'pointer',
    boxShadow: '0 10px 25px rgba(249, 115, 22, 0.3)'
  },
  section: { marginBottom: '32px' },
  sectionHeader: { marginBottom: '16px' },
  sectionTitle: { fontSize: '18px', fontWeight: '800', margin: '0 0 4px' },
  sectionSubtitle: { fontSize: '13px', color: '#94A3B8', margin: 0 },
  videoGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' },
  videoCard: { position: 'relative', borderRadius: '16px', overflow: 'hidden', cursor: 'pointer', background: '#000' },
  videoThumb: { width: '100%', aspectRatio: '9/16', objectFit: 'cover', opacity: 0.8 },
  videoOverlay: { position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  playIcon: { background: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)', width: '40px', height: '40px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '18px' },
  videoTitle: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: '8px', background: 'linear-gradient(transparent, rgba(0,0,0,0.8))', color: 'white', fontSize: '11px', fontWeight: '600', margin: 0 },
  reviewsList: { display: 'flex', flexDirection: 'column', gap: '12px' },
  reviewCard: { background: 'white', padding: '16px', borderRadius: '16px', border: '1px solid #E2E8F0' },
  reviewHeader: { display: 'flex', justifyContent: 'space-between', marginBottom: '8px' },
  reviewUser: { fontWeight: '700', fontSize: '14px' },
  reviewStars: { fontSize: '12px' },
  reviewText: { fontSize: '13px', color: '#475569', margin: 0, lineHeight: 1.5 },
  emptyMsg: { color: '#94A3B8', fontSize: '14px', fontStyle: 'italic' }
};
