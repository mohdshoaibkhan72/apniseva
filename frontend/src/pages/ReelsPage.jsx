/**
 * ReelsPage.jsx
 * ─────────────
 * Full-screen YouTube Shorts reel viewer.
 *
 * Smart mode detection:
 *  ✅ HTTPS (production  / kroeasy.com)  → YouTube iframe plays on the website
 *  🖼  HTTP  (local dev / port forwarding) → thumbnail + "Watch" button (no Error 153)
 *
 * Swipe up   → next video
 * Swipe down → previous video
 */

import { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api';

/* ── Secure origin check ── */
const IS_SECURE =
    window.location.protocol === 'https:' ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';

/* ── YouTube helpers ── */
const embedUrl = (id, muted = true) =>
    `https://www.youtube.com/embed/${id}?autoplay=1&loop=1&playlist=${id}&controls=1&modestbranding=1&rel=0&playsinline=1&mute=${muted ? 1 : 0}`;
const thumbUrl = (id) => `https://img.youtube.com/vi/${id}/maxresdefault.jpg`;
const shortsUrl = (id) => `https://youtube.com/shorts/${id}`;

export default function ReelsPage() {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [videos, setVideos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [booking, setBooking] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);  // confirmation sheet
    const [error, setError] = useState('');
    const [showGuide, setShowGuide] = useState(false);  // Swipe up guide

    /* Refs for swipe/drag detection */
    const containerRef = useRef(null);
    const viewportRef = useRef(null);
    const slideRefs = useRef([]); // for Intersection Observer
    const startY = useRef(0);
    const isDragging = useRef(false);

    /* ── Intersection Observer — unload iframes not in view ─────────────── */
    const [visibleIdx, setVisibleIdx] = useState(new Set([0]));

    useEffect(() => {
        if (!videos.length) return;
        const obs = new IntersectionObserver(
            (entries) => {
                setVisibleIdx(prev => {
                    const next = new Set(prev);
                    entries.forEach(entry => {
                        const idx = parseInt(entry.target.dataset.idx, 10);
                        if (entry.isIntersecting) {
                            next.add(idx);
                            // preload adjacent slides
                            if (idx > 0) next.add(idx - 1);
                            if (idx < videos.length - 1) next.add(idx + 1);
                        } else {
                            // Unload everything more than 1 slide away
                            if (Math.abs(idx - currentIdx) > 1) next.delete(idx);
                        }
                    });
                    return next;
                });
            },
            { threshold: 0.5 }
        );
        slideRefs.current.forEach(el => el && obs.observe(el));
        return () => obs.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [videos.length, currentIdx]);

    /* ── Fetch videos ────────────────────────────────────────────────────── */
    useEffect(() => {
        // Prevent mobile browser pull-to-refresh while reels are open
        document.body.classList.add('reels-open');
        return () => document.body.classList.remove('reels-open');
    }, []);

    useEffect(() => {
        (async () => {
            try {
                const { data } = await api.get('/videos?limit=50');
                const vids = data.data || [];
                setVideos(vids);

                // If we came from a specific video (e.g. from profile)
                const stateVidId = window.history.state?.usr?.videoId;
                if (stateVidId) {
                    const idx = vids.findIndex(v => v.videoId === stateVidId);
                    if (idx !== -1) setCurrentIdx(idx);
                }

                // Show guide if first time
                const hasSeenGuide = localStorage.getItem('reels_guide_seen');
                if (!hasSeenGuide) {
                    setShowGuide(true);
                    setTimeout(() => setShowGuide(false), 4000);
                    localStorage.setItem('reels_guide_seen', 'true');
                }
            } catch {
                setError('Failed to load videos. Please try again.');
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    /* ── Navigate helper (with animation) ─────────────────────────────── */
    const goNext = useCallback(() => {
        if (!videos.length) return;
        setCurrentIdx((i) => (i + 1) % videos.length);
    }, [videos]);

    const goPrev = useCallback(() => {
        if (!videos.length) return;
        setCurrentIdx((i) => (i - 1 + videos.length) % videos.length);
    }, [videos]);

    /* ── Touch swipe handler ──────────────────────────────────────────── */
    const onTouchStart = useCallback((e) => {
        startY.current = e.touches[0].clientY;
    }, []);

    const onTouchEnd = useCallback((e) => {
        const dy = startY.current - e.changedTouches[0].clientY;
        if (Math.abs(dy) < 50) return;
        if (dy > 0) goNext();
        else goPrev();
    }, [goNext, goPrev]);

    /* ── Mouse drag handler (desktop) ─────────────────────────────────── */
    const onMouseDown = useCallback((e) => {
        startY.current = e.clientY;
        isDragging.current = true;
    }, []);

    const onMouseUp = useCallback((e) => {
        if (!isDragging.current) return;
        isDragging.current = false;
        const dy = startY.current - e.clientY;
        if (Math.abs(dy) < 50) return;
        if (dy > 0) goNext();
        else goPrev();
    }, [goNext, goPrev]);

    /* ── Keyboard ↑/↓ arrow handler ──────────────────────────────────── */
    useEffect(() => {
        const handleKey = (e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); goNext(); }
            if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); goPrev(); }
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [goNext, goPrev]);


    /* ── Step 1: Book Now tapped — show confirmation sheet ─────────────── */
    const handleBook = () => {
        if (!user) { navigate('/login'); return; }
        setShowConfirm(true);
    };

    /* ── Step 2: User confirmed — create the booking ────────────────────── */
    const confirmBook = async () => {
        const vid = videos[currentIdx];
        if (!vid) return;
        setShowConfirm(false);
        setBooking(true);
        try {
            await api.post('/booking', {
                providerId: vid.uploaderId,
                providerType: vid.uploaderType === 'labour' ? 'labour' : 'car',
            });
            setShowSuccess(true);
            setTimeout(() => {
                setShowSuccess(false);
                navigate('/dashboard', { state: { openTab: 'bookings' } });
            }, 2000);
        } catch (err) {
            alert(err.response?.data?.message || 'Booking failed. Please try again.');
        } finally {
            setBooking(false);
        }
    };

    /* ── Guard states ────────────────────────────────────────────────────── */
    if (loading) return (
        <div style={S.center}>
            <div className="spinner" />
            <p style={{ color: '#94A3B8', marginTop: '12px', fontSize: '14px' }}>Loading videos…</p>
        </div>
    );

    if (!loading && videos.length === 0) return (
        <div style={S.center}>
            <span style={{ fontSize: '48px' }}>🎬</span>
            <p style={{ color: '#94A3B8', marginTop: '12px', fontSize: '14px' }}>No videos yet. Check back soon!</p>
        </div>
    );

    if (error) return (
        <div style={S.center}>
            <span style={{ fontSize: '48px' }}>⚠️</span>
            <p style={{ color: '#F87171', marginTop: '12px', fontSize: '14px' }}>{error}</p>
        </div>
    );

    const vid = videos[currentIdx];
    const profile = vid?.profile || {};
    const owner = vid?.userId || {};

    return (
        <>
            {/* ── 2-sec booking success overlay ── */}
            {showSuccess && (
                <div style={S.successOverlay}>
                    <div style={S.successCard}>
                        <div style={{ fontSize: '54px' }}>✅</div>
                        <h2 style={{ color: '#fff', margin: '12px 0 6px', fontSize: '20px' }}>Booking Done!</h2>
                        <p style={{ color: '#94A3B8', fontSize: '13px' }}>Redirecting to My Bookings…</p>
                    </div>
                </div>
            )}

            {/* ── Booking confirmation bottom sheet ── */}
            {showConfirm && (
                <div style={S.confirmBackdrop} onClick={() => setShowConfirm(false)}>
                    <div style={S.confirmSheet} onClick={e => e.stopPropagation()}>

                        {/* Handle bar */}
                        <div style={{ width: '40px', height: '4px', background: 'rgba(255,255,255,0.2)', borderRadius: '4px', margin: '0 auto 20px' }} />

                        {/* Title */}
                        <p style={{ color: '#94A3B8', fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px', margin: '0 0 16px', textAlign: 'center' }}>
                            Confirm Booking
                        </p>

                        {/* Worker summary card */}
                        <div style={S.confirmWorkerCard}>
                            {/* Avatar */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                {owner.avatar
                                    ? <img src={owner.avatar} alt="" style={{ width: '52px', height: '52px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #FF6600' }} />
                                    : <div style={{ width: '52px', height: '52px', borderRadius: '50%', background: '#1A365D', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: '900', fontSize: '20px', border: '2px solid #FF6600', flexShrink: 0 }}>
                                        {owner.name?.[0]?.toUpperCase() || '?'}
                                    </div>
                                }
                                <div style={{ flex: 1 }}>
                                    <p style={{ color: '#fff', fontWeight: '800', fontSize: '17px', margin: '0 0 3px' }}>{owner.name}</p>
                                    <p style={{ color: '#94A3B8', fontSize: '13px', margin: 0 }}>
                                        {vid.uploaderType === 'labour' ? '👷 Worker' : '🚗 Car Owner'}
                                        {profile.city ? ` · 📍 ${profile.city}` : ''}
                                    </p>
                                </div>
                                {profile.charges && (
                                    <div style={{ textAlign: 'right' }}>
                                        <p style={{ color: '#4ADE80', fontWeight: '900', fontSize: '20px', margin: 0 }}>₹{profile.charges}</p>
                                        <p style={{ color: '#94A3B8', fontSize: '11px', margin: 0 }}>charges</p>
                                    </div>
                                )}
                            </div>

                            {/* Divider */}
                            <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', margin: '14px 0' }} />

                            {/* Info row */}
                            <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
                                <div style={{ textAlign: 'center' }}>
                                    <p style={{ color: '#FBBF24', fontSize: '16px', margin: '0 0 2px', letterSpacing: '2px' }}>
                                        {'★'.repeat(Math.floor(profile.rating || 0))}{'☆'.repeat(5 - Math.floor(profile.rating || 0))}
                                    </p>
                                    <p style={{ color: '#94A3B8', fontSize: '11px', margin: 0 }}>{(profile.rating || 0).toFixed(1)} / 5 rating</p>
                                </div>
                                {profile.skills?.length > 0 && (
                                    <div style={{ textAlign: 'center' }}>
                                        <p style={{ color: '#A5B4FC', fontWeight: '700', fontSize: '13px', margin: '0 0 2px' }}>
                                            {profile.skills.slice(0, 2).join(', ')}
                                        </p>
                                        <p style={{ color: '#94A3B8', fontSize: '11px', margin: 0 }}>skills</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Note */}
                        <p style={{ color: '#64748B', fontSize: '12px', textAlign: 'center', margin: '12px 0 20px', lineHeight: 1.5 }}>
                            By confirming, a booking request will be sent to this worker. They will contact you shortly.
                        </p>

                        {/* Action buttons */}
                        <div style={{ display: 'flex', gap: '12px' }}>
                            <button
                                onClick={() => setShowConfirm(false)}
                                style={{ flex: 1, padding: '14px', borderRadius: '14px', border: '1.5px solid rgba(255,255,255,0.15)', background: 'transparent', color: '#fff', fontSize: '15px', fontWeight: '700', cursor: 'pointer' }}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmBook}
                                disabled={booking}
                                style={{ flex: 2, padding: '14px', borderRadius: '14px', border: 'none', background: '#FF6600', color: '#fff', fontSize: '15px', fontWeight: '800', cursor: 'pointer', boxShadow: '0 4px 20px rgba(255,102,0,0.5)' }}
                            >
                                {booking ? '⏳ Booking…' : '✅ Yes, Book Now!'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Main Reel Track ── */}
            <div
                ref={viewportRef}
                style={S.page}
                onTouchStart={onTouchStart}
                onTouchEnd={onTouchEnd}
                onMouseDown={onMouseDown}
                onMouseUp={onMouseUp}
            >
                {/* Invisible swipe-capture layer: pointer-events:none so it NEVER blocks clicks */}
                <div style={S.swipeZone} aria-hidden="true" />

                <div
                    ref={containerRef}
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        width: '100%',
                        height: '100%',
                        transition: 'transform 0.45s cubic-bezier(0.15, 0.3, 0.25, 1)',
                        transform: `translateY(-${currentIdx * 100}%)`,
                    }}
                >
                    {videos.map((v, index) => {
                        const isCurrent = index === currentIdx;
                        const isAdjacent = Math.abs(index - currentIdx) <= 1;

                        // Optimization: only render iframes for current and adjacent slides
                        if (!isAdjacent && videos.length > 3) {
                            return <div key={v.videoId} style={{ height: '100dvh', background: '#000', flexShrink: 0 }} />;
                        }

                        const p = v.profile || {};
                        const o = v.userId || {};

                        return (
                            <div
                              key={v._id || v.videoId}
                              ref={el => slideRefs.current[index] = el}
                              data-idx={index}
                              style={S.reelSlide}
                            >
                                {/* VIDEO AREA */}
                                {IS_SECURE ? (
                                    <iframe
                                        src={visibleIdx.has(index) ? embedUrl(v.videoId, index !== currentIdx) : ''}
                                        title={v.title || 'Worker reel'}
                                        style={S.iframe}
                                        allow="autoplay; encrypted-media; fullscreen; picture-in-picture; playsinline; accelerometer; gyroscope"
                                        allowFullScreen
                                        loading="lazy"
                                    />
                                ) : (
                                    <>
                                        <img
                                            src={thumbUrl(v.videoId)}
                                            alt={v.title || 'Video thumbnail'}
                                            style={S.thumbBg}
                                            onError={(e) => {
                                                if (!e.target.src.includes('hqdefault'))
                                                    e.target.src = `https://img.youtube.com/vi/${v.videoId}/hqdefault.jpg`;
                                            }}
                                        />
                                        <a
                                            href={shortsUrl(v.videoId)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            style={S.playBtn}
                                        >
                                            <svg viewBox="0 0 68 48" width="60" height="43">
                                                <path d="M66.5 7.7c-.8-2.9-3-5.2-5.9-6C55.8 0 34 0 34 0S12.2 0 7.4 1.6c-2.9.8-5.1 3.1-5.9 6C0 12.5 0 24 0 24s0 11.5 1.5 16.3c.8 2.9 3 5.2 5.9 6C12.2 48 34 48 34 48s21.8 0 26.6-1.6c2.9-.8 5.1-3.1 5.9-6C68 35.5 68 24 68 24s0-11.5-1.5-16.3z" fill="#ff0000" />
                                                <path d="M45 24 27 14v20" fill="#fff" />
                                            </svg>
                                        </a>
                                    </>
                                )}


                                {/* Gradient */}
                                <div style={S.gradient} />

                                {/* Info Card */}
                                <div style={S.card}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px' }}>
                                        {o.avatar
                                            ? <img src={o.avatar} alt={o.name} style={S.avatar} />
                                            : <div style={S.avatarFallback}>{o.name?.[0]?.toUpperCase() || '?'}</div>
                                        }
                                        <div style={{ flex: 1, minWidth: 0, cursor: 'pointer' }} onClick={() => navigate(`/profile/${v.uploaderType === 'labour' ? 'labour' : 'car'}/${v.uploaderId}`)}>
                                            <p style={S.name}>{o.name || 'Worker'} <span style={{ fontSize: '10px', opacity: 0.7 }}>›</span></p>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginTop: '3px' }}>
                                                <span style={S.typePill}>{v.uploaderType === 'labour' ? '👷 Worker' : '🚗 Car Owner'}</span>
                                                {p.city && <span style={S.cityTag}>📍 {p.city}</span>}
                                            </div>
                                        </div>
                                        {p.charges && (
                                            <div style={S.chargeBadge}>
                                                <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.65)', fontWeight: '600' }}>from</span>
                                                <span style={{ fontSize: '20px', fontWeight: '900', color: '#4ADE80', lineHeight: 1 }}>₹{p.charges}</span>
                                            </div>
                                        )}
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                                        <div style={S.ratingBox}>
                                            <span style={{ color: '#FBBF24', fontSize: '15px', letterSpacing: '2px' }}>
                                                {'★'.repeat(Math.floor(p.rating || 0))}{'☆'.repeat(5 - Math.floor(p.rating || 0))}
                                            </span>
                                            <span style={{ color: '#FCD34D', fontWeight: '800', fontSize: '14px' }}>{(p.rating || 0).toFixed(1)}</span>
                                        </div>
                                        {p.experience && <span style={S.expTag}>🕐 {p.experience} yrs exp.</span>}
                                    </div>
                                    {v.uploaderType === 'labour' && p.skills?.length > 0 && (
                                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '12px' }}>
                                            {p.skills.slice(0, 4).map((s) => <span key={s} style={S.skill}>{s}</span>)}
                                        </div>
                                    )}
                                    {v.title && <p style={S.caption}>💬 {v.title}</p>}
                                    <button onClick={handleBook} disabled={booking} style={S.bookBtn}>
                                        {booking ? '⏳ Booking…' : '📅 Book Now'}
                                    </button>
                                    {!user && (
                                        <p style={S.loginHint}>
                                            <span style={{ color: '#FF8533', cursor: 'pointer', textDecoration: 'underline' }} onClick={() => navigate('/login')}>Login</span> or <span style={{ color: '#FF8533', cursor: 'pointer', textDecoration: 'underline' }} onClick={() => navigate('/register')}>Register</span> to book
                                        </p>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* ── Swipe Guide Overlay ── */}
            {showGuide && (
                <div style={S.guideOverlay} onClick={() => setShowGuide(false)}>
                    <div style={S.guideContent}>
                        <div style={S.handIcon}>☝️</div>
                        <p style={S.guideText}>Swipe up for more workers</p>
                    </div>
                </div>
            )}
        </>
    );
}

/* ── Styles ─────────────────────────────────────────────────────────────── */
const S = {
    page: {
        /* Covers EVERYTHING — video, bottom nav, all other UI.
           True full-screen like Instagram Reels.             */
        position: 'fixed',
        top: 0, left: 0, right: 0, bottom: 0,
        width: '100%',
        height: '100dvh',
        background: '#000',
        overflow: 'hidden',
        zIndex: 500,
        /* Prevent mobile browser pull-to-refresh & overscroll navigation */
        overscrollBehavior: 'none',
        touchAction: 'none',
    },
    reelSlide: {
        position: 'relative',
        width: '100%',
        height: '100dvh',
        flexShrink: 0,
        overflow: 'hidden',
    },
    iframe: {
        position: 'absolute', top: 0, left: 0,
        width: '100%', height: '100%',
        border: 'none',
    },
    swipeZone: {
        /* Transparent marker layer — pointer-events:none so it NEVER blocks buttons/links.
           Swipe events are now captured on the page div itself. */
        position: 'absolute', top: 0, left: 0, right: 0,
        height: '100%',
        zIndex: 5,
        background: 'transparent',
        pointerEvents: 'none',   // ← KEY FIX: never intercepts clicks
        touchAction: 'pan-y',
    },
    thumbBg: {
        position: 'absolute', top: 0, left: 0,
        width: '100%', height: '100%',
        objectFit: 'cover',
        filter: 'brightness(0.7)',
    },
    playBtn: {
        position: 'absolute', top: '42%', left: '50%',
        transform: 'translate(-50%, -50%)',
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        zIndex: 6, textDecoration: 'none',
        filter: 'drop-shadow(0 4px 16px rgba(0,0,0,0.7))',
    },
    httpBadge: {
        position: 'absolute', top: '14px', left: '50%',
        transform: 'translateX(-50%)',
        background: 'rgba(0,0,0,0.55)',
        color: '#94A3B8', fontSize: '10px', fontWeight: '600',
        padding: '4px 10px', borderRadius: '20px',
        whiteSpace: 'nowrap', zIndex: 10,
        backdropFilter: 'blur(4px)',
    },
    gradient: {
        /* Covers bottom 68% — dark enough for white text on any video colour */
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: '68%',
        background: 'linear-gradient(to top, rgba(0,0,0,0.94) 0%, rgba(0,0,0,0.78) 28%, rgba(0,0,0,0.35) 58%, transparent 100%)',
        pointerEvents: 'none',
    },
    /* ── Info overlay ──
       Pinned to the very bottom of screen (no gap).
       background: transparent — video + gradient shows through.
       pointerEvents:auto ensures ALL buttons inside it are clickable. */
    card: {
        position: 'absolute',
        bottom: 0, left: 0, right: 0,
        padding: '0 16px 28px',
        zIndex: 20,             // ← raised above swipeZone (z:5)
        background: 'transparent',
        pointerEvents: 'auto',  // ← ensures all children are clickable
    },
    avatar: {
        width: '42px', height: '42px',
        borderRadius: '50%', objectFit: 'cover',
        border: '2px solid #FF6600',
    },
    avatarFallback: {
        width: '42px', height: '42px', borderRadius: '50%',
        background: '#1A365D',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: '#fff', fontWeight: '800', fontSize: '16px',
        border: '2px solid #FF6600', flexShrink: 0,
    },
    name: {
        color: '#FFFFFF',
        fontWeight: '800',
        fontSize: '17px',
        margin: 0,
        lineHeight: 1.25,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        textShadow: '0 1px 6px rgba(0,0,0,0.7)',
    },
    typePill: {
        background: 'rgba(255,255,255,0.18)',
        border: '1px solid rgba(255,255,255,0.3)',
        color: '#FFFFFF',
        padding: '3px 9px', borderRadius: '20px',
        fontSize: '11px', fontWeight: '700',
        whiteSpace: 'nowrap',
        backdropFilter: 'blur(4px)',
    },
    cityTag: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: '12px',
        fontWeight: '600',
        textShadow: '0 1px 4px rgba(0,0,0,0.6)',
    },
    chargeBadge: {
        display: 'flex', flexDirection: 'column', alignItems: 'flex-end',
        flexShrink: 0,
    },
    ratingBox: {
        display: 'flex', alignItems: 'center', gap: '4px',
    },
    expTag: {
        color: 'rgba(255,255,255,0.7)', fontSize: '12px', fontWeight: '600',
    },
    skill: {
        background: 'linear-gradient(135deg, rgba(79,70,229,0.3) 0%, rgba(124,58,237,0.3) 100%)',
        border: '1px solid rgba(255,255,255,0.4)',
        color: '#FFFFFF',
        padding: '5px 12px', borderRadius: '12px',
        fontSize: '11px', fontWeight: '800',
        backdropFilter: 'blur(10px)',
        textShadow: '0 1px 3px rgba(0,0,0,0.5)',
        boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
    },
    caption: {
        color: 'rgba(255,255,255,0.88)',
        fontSize: '13px',
        margin: '0 0 12px', lineHeight: 1.4,
        borderLeft: '3px solid rgba(255,255,255,0.4)',
        paddingLeft: '10px',
        textShadow: '0 1px 4px rgba(0,0,0,0.6)',
    },
    bookBtn: {
        width: '100%', padding: '13px',
        background: '#FF6600',
        color: '#fff', border: 'none', borderRadius: '14px',
        fontSize: '15px', fontWeight: '700', cursor: 'pointer',
        boxShadow: '0 4px 20px rgba(255,102,0,0.5)',
        transition: 'opacity .2s', marginBottom: '8px',
    },
    loginHint: { color: '#94A3B8', fontSize: '12px', textAlign: 'center', margin: 0 },

    center: {
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        minHeight: '100dvh', background: '#0F0F1A',
    },
    successOverlay: {
        position: 'fixed', inset: 0,
        background: 'rgba(0,0,0,0.85)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 9999, backdropFilter: 'blur(6px)',
    },
    successCard: {
        background: '#1A365D',
        borderRadius: '24px', padding: '36px 40px',
        textAlign: 'center',
        boxShadow: '0 20px 60px rgba(26,54,93,0.6)',
    },
    /* ── Booking confirmation bottom sheet ── */
    confirmBackdrop: {
        position: 'fixed', inset: 0,
        background: 'rgba(0,0,0,0.75)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
        zIndex: 9998,
    },
    confirmSheet: {
        background: 'linear-gradient(180deg, #1A1A2E 0%, #0F0F1A 100%)',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: '28px 28px 0 0',
        padding: '16px 20px 36px',
        width: '100%',
        maxWidth: '480px',
        boxShadow: '0 -8px 40px rgba(0,0,0,0.6)',
    },
    confirmWorkerCard: {
        background: 'rgba(255,255,255,0.05)',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: '16px',
        padding: '16px',
        marginBottom: '4px',
    },
    guideOverlay: {
        position: 'fixed', inset: 0, zIndex: 600,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(0,0,0,0.4)', pointerEvents: 'none',
        animation: 'fadeInOut 4s forwards',
    },
    guideContent: { textAlign: 'center' },
    handIcon: {
        fontSize: '64px', animation: 'swipeUp 2s infinite',
        filter: 'drop-shadow(0 0 20px rgba(255,255,255,0.5))'
    },
    guideText: {
        color: 'white', fontSize: '18px', fontWeight: '800',
        marginTop: '20px', textShadow: '0 2px 10px rgba(0,0,0,0.8)'
    }
};
