import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CarOwnerDrawer from './CarOwnerDrawer';
import { useLanguage } from '../context/LanguageContext';

export default function CarCard({ car, userId }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { t } = useLanguage();
  const navigate = useNavigate();
  const owner = car.ownerId?.userId;

  const goToProfile = (e) => {
    e.stopPropagation();
    navigate(`/profile/car/${car._id}`);
  };

  return (
    <>
      {/* Card — clicking anywhere opens the drawer */}
      <div
        className="card"
        onClick={() => setDrawerOpen(true)}
        style={{ padding: '16px', cursor: 'pointer', transition: 'transform 0.15s, box-shadow 0.15s' }}
        onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.12)'; }}
        onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = ''; }}
      >
        {/* Car Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
          <div onClick={goToProfile} style={{ cursor: 'pointer' }}>
            <div style={{ fontSize: '17px', fontWeight: '700', color: '#0F172A' }}>🚗 {car.carName} <span style={{ fontSize: '10px', verticalAlign: 'middle', opacity: 0.5 }}>›</span></div>
            <div style={{ fontSize: '13px', color: '#64748B' }}>
              {car.modelYear} • {owner?.name || t('ownerDetails')} • 🏙️ {car.city || owner?.city}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '20px', fontWeight: '800', color: '#1E3A8A' }}>₹{car.basePrice}</div>
            <div style={{ fontSize: '11px', color: '#64748B' }}>{t('perKm')}</div>
          </div>
        </div>

        {/* Badges */}
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '12px' }}>
          {car.seats ? <span className="badge badge-blue">🪑 {car.seats} {t('seater')}</span> : null}
          <span className="badge badge-green">🧑‍✈️ {t('withDriver')}</span>
          <span className={`badge ${car.availability ? 'badge-green' : 'badge-red'}`}>
            {car.availability ? `✅ ${t('availableText')}` : `❌ ${t('unavailableText')}`}
          </span>
          {car.numberPlate && (
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: '4px',
              background: '#1E3A8A', color: 'white',
              borderRadius: '6px', padding: '3px 10px',
              fontSize: '11px', fontWeight: '700', letterSpacing: '0.5px',
              fontFamily: 'monospace',
            }}>
              🔢 {car.numberPlate}
            </span>
          )}
        </div>

        {/* Stats + tap hint */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* Star Rating */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
              {[1,2,3,4,5].map(i => (
                <span key={i} style={{ fontSize: '13px', color: i <= Math.round(car.rating || 0) ? '#F59E0B' : '#D1D5DB' }}>★</span>
              ))}
              <span style={{ fontSize: '12px', color: '#64748B', marginLeft: '3px' }}>
                {car.reviewCount > 0 ? `${(car.rating || 0).toFixed(1)} (${car.reviewCount})` : <span style={{ color: '#94A3B8', fontStyle: 'italic' }}>{t('newLabel')}</span>}
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ fontSize: '12px', color: '#94A3B8' }}>{t('viewDetails')}</span>
            <span style={{ fontSize: '18px', color: '#2563EB' }}>›</span>
          </div>
        </div>
      </div>

      {/* Slide-in Drawer */}
      {drawerOpen && (
        <CarOwnerDrawer
          car={car}
          userId={userId}
          onClose={() => setDrawerOpen(false)}
        />
      )}
    </>
  );
}
