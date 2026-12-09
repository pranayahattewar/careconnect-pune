import { BloodGroup, Donor, Specialization } from '../types';
import { getAreaCoords, getDistanceKm } from './geo';

export const SPECIALIZATIONS: Specialization[] = [
  'General Physician',
  'Cardiologist',
  'Dermatologist',
  'Pediatrician',
  'Orthopedic',
  'Gynecologist',
  'ENT',
  'Neurologist',
];

export const BLOOD_GROUPS: BloodGroup[] = ['O+', 'B+', 'A+', 'AB+', 'O-', 'B-', 'A-', 'AB-'];

// Key: Recipient blood group -> Value: Compatible donor blood groups (in priority order)
export const COMPATIBLE_DONORS: Record<BloodGroup, BloodGroup[]> = {
  'O-': ['O-'],
  'O+': ['O+', 'O-'],
  'A-': ['A-', 'O-'],
  'A+': ['A+', 'A-', 'O+', 'O-'],
  'B-': ['B-', 'O-'],
  'B+': ['B+', 'B-', 'O+', 'O-'],
  'AB-': ['AB-', 'A-', 'B-', 'O-'],
  'AB+': ['AB+', 'AB-', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-'],
};

export interface DonorMatchResult {
  donor: Donor;
  score: number;
  compatibility: 'perfect' | 'compatible' | 'incompatible';
  distanceKm: number;
  eligible: boolean;
  eligibleInDays: number;
}

export function daysSinceDate(isoDate: string): number {
  const diff = Date.now() - new Date(isoDate).getTime();
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
}

export function scoreDonorMatch(
  donor: Donor,
  targetBloodGroup: BloodGroup | 'ALL',
  targetArea: string
): DonorMatchResult {
  const days = daysSinceDate(donor.lastDonated);
  const eligible = days >= 90;
  const eligibleInDays = eligible ? 0 : 90 - days;

  const targetCoords = getAreaCoords(targetArea);
  const donorCoords = getAreaCoords(donor.area);
  const distanceKm = getDistanceKm(targetCoords.lat, targetCoords.lng, donorCoords.lat, donorCoords.lng);

  let compatibility: 'perfect' | 'compatible' | 'incompatible' = 'compatible';
  if (targetBloodGroup !== 'ALL') {
    if (donor.bloodGroup === targetBloodGroup) {
      compatibility = 'perfect';
    } else if (COMPATIBLE_DONORS[targetBloodGroup].includes(donor.bloodGroup)) {
      compatibility = 'compatible';
    } else {
      compatibility = 'incompatible';
    }
  } else {
    compatibility = 'perfect';
  }

  let score = 0;
  if (compatibility === 'perfect') score += 45;
  else if (compatibility === 'compatible') score += 30;

  if (donor.area === targetArea) score += 20;
  else if (distanceKm <= 5) score += 14;
  else if (distanceKm <= 10) score += 8;

  if (donor.available) score += 15;
  if (donor.verified) score += 10;
  if (eligible) score += 10;
  else score = Math.max(15, score - 25);

  return {
    donor,
    score: Math.min(100, Math.max(0, score)),
    compatibility,
    distanceKm,
    eligible,
    eligibleInDays,
  };
}
