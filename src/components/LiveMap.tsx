import React, { useEffect, useMemo, useState } from 'react';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Phone, Star, Navigation } from 'lucide-react';
import { Hospital, User } from '../types';
import { getAreaCoords } from '../utils/geo';

function createPinIcon(color: string, label: string, pulse = false) {
  return L.divIcon({
    className: 'careconnect-map-pin',
    html: `<div style="position:relative;display:flex;align-items:center;justify-content:center;">
      ${pulse ? `<span style="position:absolute;width:34px;height:34px;border-radius:9999px;background:${color};opacity:0.32;animation:ping 1.4s cubic-bezier(0,0,0.2,1) infinite;"></span>` : ''}
      <div style="width:28px;height:28px;border-radius:9999px;background:${color};border:2.5px solid #ffffff;box-shadow:0 3px 10px rgba(15,23,42,0.35);display:flex;align-items:center;justify-content:center;color:#ffffff;font-weight:700;font-size:11px;font-family:Inter,sans-serif;">${label}</div>
    </div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

function RecenterView({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], map.getZoom());
  }, [lat, lng, map]);
  return null;
}

export function CareFacilitiesMap({
  hospitals,
  userLat,
  userLng,
}: {
  hospitals: Array<Hospital & { distanceKm?: number }>;
  userLat: number;
  userLng: number;
}) {
  const userIcon = useMemo(() => createPinIcon('#2563EB', 'You', true), []);
  const hospIcon = useMemo(() => createPinIcon('#0D9488', 'H', false), []);
  const bloodIcon = useMemo(() => createPinIcon('#DC2626', 'B', false), []);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <div className="h-[440px] w-full">
        <MapContainer
          center={[userLat, userLng]}
          zoom={12}
          scrollWheelZoom={false}
          className="h-full w-full"
        >
          <RecenterView lat={userLat} lng={userLng} />
          <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={[userLat, userLng]} icon={userIcon}>
            <Popup>
              <div className="text-xs">
                <p className="font-semibold text-slate-900">Your Location</p>
                <p className="text-slate-600">Pune Reference Point</p>
              </div>
            </Popup>
          </Marker>
          {hospitals.map((h) => (
            <Marker
              key={h.id}
              position={[h.lat, h.lng]}
              icon={h.type === 'blood_bank' ? bloodIcon : hospIcon}
            >
              <Popup>
                <div className="min-w-[180px] space-y-1 text-xs">
                  <p className="font-semibold text-slate-900">{h.name}</p>
                  <p className="text-slate-600">
                    {h.area} · {h.open24x7 ? 'Open 24x7' : 'Clinic Hours'}
                  </p>
                  {typeof h.distanceKm === 'number' && (
                    <p className="font-medium text-teal-700 tabular-nums">
                      {h.distanceKm} km away
                    </p>
                  )}
                  <a
                    href={`tel:${h.phone}`}
                    className="inline-block pt-1 font-semibold text-blue-600 hover:underline"
                  >
                    Call {h.phone}
                  </a>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}

export function LiveTrackingMap({
  pickupArea,
  destinationArea,
  volunteer,
  status,
}: {
  pickupArea: string;
  destinationArea: string;
  volunteer?: User;
  status: string;
}) {
  const pickup = useMemo(() => getAreaCoords(pickupArea), [pickupArea]);
  const destination = useMemo(() => getAreaCoords(destinationArea), [destinationArea]);

  const [progress, setProgress] = useState(0.18);

  useEffect(() => {
    if (status !== 'in_progress') return;
    const timer = window.setInterval(() => {
      setProgress((prev) => (prev >= 0.96 ? 0.12 : Math.min(0.96, prev + 0.04)));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  const currentLat = pickup.lat + (destination.lat - pickup.lat) * progress;
  const currentLng = pickup.lng + (destination.lng - pickup.lng) * progress;
  const etaMinutes = Math.max(1, Math.round((1 - progress) * 14));

  const pickupIcon = useMemo(() => createPinIcon('#2563EB', 'P', false), []);
  const destIcon = useMemo(() => createPinIcon('#16A34A', 'H', false), []);
  const volIcon = useMemo(() => createPinIcon('#7C3AED', 'V', true), []);

  const centerLat = (pickup.lat + destination.lat) / 2;
  const centerLng = (pickup.lng + destination.lng) / 2;

  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-violet-200 dark:border-violet-800/70 bg-violet-50/40 dark:bg-violet-950/20">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-violet-200/70 dark:border-violet-800/50 px-4 py-3">
        <div>
          <p className="text-xs font-semibold text-violet-900 dark:text-violet-200">
            Live Volunteer Tracking · {pickupArea} to {destinationArea}
          </p>
          {volunteer && (
            <p className="mt-0.5 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <span className="font-medium">{volunteer.name}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-0.5 tabular-nums">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {volunteer.ratingAvg?.toFixed(1) ?? '4.8'}
              </span>
            </p>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Estimated Arrival</p>
            <p className="font-display text-sm font-bold tabular-nums text-violet-700 dark:text-violet-300">
              {etaMinutes} min
            </p>
          </div>
          {volunteer && (
            <a
              href={`tel:${volunteer.phone}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-violet-600 px-3 text-xs font-semibold text-white hover:bg-violet-700 whitespace-nowrap shrink-0"
            >
              <Phone className="h-3.5 w-3.5" />
              Call
            </a>
          )}
        </div>
      </div>

      <div className="h-56 w-full">
        <MapContainer
          center={[centerLat, centerLng]}
          zoom={12}
          scrollWheelZoom={false}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Polyline
            positions={[
              [pickup.lat, pickup.lng],
              [destination.lat, destination.lng],
            ]}
            pathOptions={{ color: '#7C3AED', weight: 4, dashArray: '6 8' }}
          />
          <Marker position={[pickup.lat, pickup.lng]} icon={pickupIcon}>
            <Popup>Pickup: {pickupArea}</Popup>
          </Marker>
          <Marker position={[destination.lat, destination.lng]} icon={destIcon}>
            <Popup>Destination: {destinationArea}</Popup>
          </Marker>
          <Marker position={[currentLat, currentLng]} icon={volIcon}>
            <Popup>
              <div className="text-xs">
                <p className="font-semibold">{volunteer?.name ?? 'Volunteer'}</p>
                <p className="inline-flex items-center gap-1 text-violet-700">
                  <Navigation className="h-3 w-3" /> En route ({etaMinutes} min away)
                </p>
              </div>
            </Popup>
          </Marker>
        </MapContainer>
      </div>
    </div>
  );
}
