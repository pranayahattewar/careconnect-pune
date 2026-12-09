export interface AreaCoord {
  name: string;
  lat: number;
  lng: number;
}

export const PUNE_AREA_COORDS: Record<string, { lat: number; lng: number }> = {
  Kondhwa: { lat: 18.4637, lng: 73.8890 },
  Wanowrie: { lat: 18.4985, lng: 73.8967 },
  Kothrud: { lat: 18.5074, lng: 73.8077 },
  Deccan: { lat: 18.5167, lng: 73.8412 },
  Baner: { lat: 18.5590, lng: 73.7868 },
  Hadapsar: { lat: 18.5089, lng: 73.9260 },
  'Viman Nagar': { lat: 18.5679, lng: 73.9143 },
  Camp: { lat: 18.5120, lng: 73.8780 },
  Swargate: { lat: 18.5018, lng: 73.8636 },
};

export const PUNE_AREAS = Object.keys(PUNE_AREA_COORDS);

export function getAreaCoords(area?: string): { lat: number; lng: number } {
  if (area && PUNE_AREA_COORDS[area]) {
    return PUNE_AREA_COORDS[area];
  }
  return PUNE_AREA_COORDS.Kondhwa;
}

export function getDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function formatTimeAgo(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function maskPhone(phone: string): string {
  if (phone.length <= 4) return phone;
  return `${phone.slice(0, 2)}XXXXXX${phone.slice(-2)}`;
}

export function downloadIcsFile(params: {
  title: string;
  description: string;
  location: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  filename: string;
}) {
  const cleanDate = params.date.replace(/-/g, '');
  const [hh, mm] = params.time.split(':');
  const startStr = `${cleanDate}T${hh}${mm}00`;
  const endHour = String(Number(hh) + (Number(mm) >= 30 ? 1 : 0)).padStart(2, '0');
  const endMin = Number(mm) >= 30 ? String(Number(mm) - 30).padStart(2, '0') : String(Number(mm) + 30).padStart(2, '0');
  const endStr = `${cleanDate}T${endHour}${endMin}00`;

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CareConnect//Pune Healthcare//EN',
    'BEGIN:VEVENT',
    `UID:${Date.now()}@careconnect.demo`,
    `DTSTAMP:${cleanDate}T000000Z`,
    `DTSTART:${startStr}`,
    `DTEND:${endStr}`,
    `SUMMARY:${params.title}`,
    `DESCRIPTION:${params.description.replace(/\n/g, '\\n')}`,
    `LOCATION:${params.location}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = params.filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
