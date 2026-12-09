import {
  Appointment,
  AppointmentStatus,
  AssistanceRequest,
  BloodGroup,
  BloodStockMap,
  DbSchema,
  Doctor,
  Donor,
  HealthPassport,
  Hospital,
  Notification,
  ProviderEntry,
  Slot,
  SosEvent,
  SupportRequest,
  SupportRequestStatus,
  UrgencyLevel,
  User,
  WeeklyTrendPoint,
} from '../types';
import { getAreaCoords, getDistanceKm } from '../utils/geo';

const STORAGE_KEY = 'careconnect_db_v1';

const delay = (ms = 320 + Math.floor(Math.random() * 140)) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

function addDaysIso(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().split('T')[0];
}

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 24 * 3600 * 1000).toISOString().split('T')[0];
}

function createSeedData(): DbSchema {
  const users: User[] = [
    {
      id: 'u_riya',
      name: 'Riya Sharma',
      role: 'patient',
      city: 'Pune',
      area: 'Kondhwa',
      phone: '9823011001',
    },
    {
      id: 'u_arjun',
      name: 'Arjun Patil',
      role: 'patient',
      city: 'Pune',
      area: 'Hadapsar',
      phone: '9823011002',
    },
    {
      id: 'u_meera',
      name: 'Dr. Meera Kulkarni',
      role: 'provider',
      city: 'Pune',
      area: 'Kondhwa',
      phone: '9823011003',
      hospitalId: 'h_sanjeevani',
    },
    {
      id: 'u_sameer',
      name: 'Sameer Joshi',
      role: 'volunteer',
      city: 'Pune',
      area: 'Kondhwa',
      phone: '9823011004',
      points: 180,
      badges: ['First Responder', 'Lifesaver'],
      ratingAvg: 4.8,
      ratingCount: 6,
    },
    {
      id: 'u_neha',
      name: 'Neha Deshmukh',
      role: 'volunteer',
      city: 'Pune',
      area: 'Deccan',
      phone: '9823011005',
      points: 120,
      badges: ['First Responder'],
      ratingAvg: 4.7,
      ratingCount: 4,
    },
  ];

  const hospitals: Hospital[] = [
    {
      id: 'h_sanjeevani',
      name: 'Sanjeevani Multispeciality Hospital',
      type: 'hospital',
      area: 'Kondhwa',
      city: 'Pune',
      address: 'NIBM Road, Kondhwa Khurd, Pune 411048',
      phone: '02026831001',
      ...getAreaCoords('Kondhwa'),
      rating: 4.7,
      open24x7: true,
    },
    {
      id: 'h_lifeline',
      name: 'Lifeline Care Hospital',
      type: 'hospital',
      area: 'Wanowrie',
      city: 'Pune',
      address: 'Salunke Vihar Road, Wanowrie, Pune 411040',
      phone: '02026851002',
      ...getAreaCoords('Wanowrie'),
      rating: 4.6,
      open24x7: true,
    },
    {
      id: 'h_aarogya',
      name: 'Aarogya Clinic',
      type: 'clinic',
      area: 'Kothrud',
      city: 'Pune',
      address: 'Paud Road, Near Karve Statue, Kothrud, Pune 411038',
      phone: '02025431003',
      ...getAreaCoords('Kothrud'),
      rating: 4.4,
      open24x7: false,
    },
    {
      id: 'h_sahyadri',
      name: 'Sahyadri Heart Centre',
      type: 'hospital',
      area: 'Deccan',
      city: 'Pune',
      address: 'Karve Road, Deccan Gymkhana, Pune 411004',
      phone: '02025671004',
      ...getAreaCoords('Deccan'),
      rating: 4.9,
      open24x7: true,
    },
    {
      id: 'h_curewell',
      name: "Curewell Children's Clinic",
      type: 'clinic',
      area: 'Baner',
      city: 'Pune',
      address: 'Baner High Street, Baner, Pune 411045',
      phone: '02027291005',
      ...getAreaCoords('Baner'),
      rating: 4.7,
      open24x7: false,
    },
    {
      id: 'h_orbit',
      name: 'Orbit Ortho and Spine Hospital',
      type: 'hospital',
      area: 'Hadapsar',
      city: 'Pune',
      address: 'Magarpatta Main Road, Hadapsar, Pune 411028',
      phone: '02026891006',
      ...getAreaCoords('Hadapsar'),
      rating: 4.5,
      open24x7: true,
    },
    {
      id: 'h_shree',
      name: 'Shree Skin and Wellness Clinic',
      type: 'clinic',
      area: 'Viman Nagar',
      city: 'Pune',
      address: 'Datta Mandir Chowk, Viman Nagar, Pune 411014',
      phone: '02026631007',
      ...getAreaCoords('Viman Nagar'),
      rating: 4.6,
      open24x7: false,
    },
    {
      id: 'h_citycare',
      name: 'CityCare Hospital',
      type: 'hospital',
      area: 'Camp',
      city: 'Pune',
      address: 'MG Road, Camp, Pune 411001',
      phone: '02026131008',
      ...getAreaCoords('Camp'),
      rating: 4.5,
      open24x7: true,
    },
    {
      id: 'h_reddrop',
      name: 'Red Drop Blood Bank',
      type: 'blood_bank',
      area: 'Swargate',
      city: 'Pune',
      address: 'Tilak Road, Near Swargate Chowk, Pune 411042',
      phone: '02024441009',
      ...getAreaCoords('Swargate'),
      rating: 4.8,
      open24x7: true,
    },
    {
      id: 'h_healwell',
      name: 'HealWell Pharmacy and Medical Store',
      type: 'pharmacy',
      area: 'Kondhwa',
      city: 'Pune',
      address: 'Kausar Baugh Main Road, Kondhwa, Pune 411048',
      phone: '02026831010',
      ...getAreaCoords('Kondhwa'),
      rating: 4.3,
      open24x7: true,
    },
  ];

  const doctors: Doctor[] = [
    {
      id: 'd_rao',
      name: 'Dr. Rajesh Rao',
      specialization: 'Cardiologist',
      hospitalId: 'h_sanjeevani',
      experienceYears: 15,
      rating: 4.9,
      area: 'Kondhwa',
      city: 'Pune',
      languages: ['English', 'Hindi', 'Marathi'],
      fee: 900,
    },
    {
      id: 'd_gokhale',
      name: 'Dr. Vikram Gokhale',
      specialization: 'Cardiologist',
      hospitalId: 'h_sahyadri',
      experienceYears: 18,
      rating: 4.9,
      area: 'Deccan',
      city: 'Pune',
      languages: ['English', 'Marathi'],
      fee: 1100,
    },
    {
      id: 'd_deshpande',
      name: 'Dr. Anjali Deshpande',
      specialization: 'General Physician',
      hospitalId: 'h_sanjeevani',
      experienceYears: 9,
      rating: 4.7,
      area: 'Kondhwa',
      city: 'Pune',
      languages: ['English', 'Hindi', 'Marathi'],
      fee: 450,
    },
    {
      id: 'd_kulkarni_r',
      name: 'Dr. Rohan Kulkarni',
      specialization: 'General Physician',
      hospitalId: 'h_aarogya',
      experienceYears: 7,
      rating: 4.5,
      area: 'Kothrud',
      city: 'Pune',
      languages: ['Marathi', 'Hindi', 'English'],
      fee: 350,
    },
    {
      id: 'd_iyer',
      name: 'Dr. Sneha Iyer',
      specialization: 'General Physician',
      hospitalId: 'h_citycare',
      experienceYears: 11,
      rating: 4.6,
      area: 'Camp',
      city: 'Pune',
      languages: ['English', 'Hindi'],
      fee: 500,
    },
    {
      id: 'd_nair',
      name: 'Dr. Kavita Nair',
      specialization: 'Pediatrician',
      hospitalId: 'h_curewell',
      experienceYears: 12,
      rating: 4.8,
      area: 'Baner',
      city: 'Pune',
      languages: ['English', 'Hindi'],
      fee: 600,
    },
    {
      id: 'd_joshi_a',
      name: 'Dr. Amitabh Joshi',
      specialization: 'Pediatrician',
      hospitalId: 'h_lifeline',
      experienceYears: 8,
      rating: 4.6,
      area: 'Wanowrie',
      city: 'Pune',
      languages: ['English', 'Hindi', 'Marathi'],
      fee: 550,
    },
    {
      id: 'd_patwardhan',
      name: 'Dr. Suresh Patwardhan',
      specialization: 'Orthopedic',
      hospitalId: 'h_orbit',
      experienceYears: 16,
      rating: 4.8,
      area: 'Hadapsar',
      city: 'Pune',
      languages: ['Marathi', 'Hindi', 'English'],
      fee: 800,
    },
    {
      id: 'd_chavan',
      name: 'Dr. Priya Chavan',
      specialization: 'Orthopedic',
      hospitalId: 'h_sanjeevani',
      experienceYears: 10,
      rating: 4.6,
      area: 'Kondhwa',
      city: 'Pune',
      languages: ['Marathi', 'English'],
      fee: 700,
    },
    {
      id: 'd_bhosale',
      name: 'Dr. Manasi Bhosale',
      specialization: 'Dermatologist',
      hospitalId: 'h_shree',
      experienceYears: 6,
      rating: 4.7,
      area: 'Viman Nagar',
      city: 'Pune',
      languages: ['English', 'Hindi', 'Marathi'],
      fee: 650,
    },
    {
      id: 'd_verma',
      name: 'Dr. Nikhil Verma',
      specialization: 'Dermatologist',
      hospitalId: 'h_sahyadri',
      experienceYears: 5,
      rating: 4.4,
      area: 'Deccan',
      city: 'Pune',
      languages: ['English', 'Hindi'],
      fee: 600,
    },
    {
      id: 'd_kale',
      name: 'Dr. Sunita Kale',
      specialization: 'Gynecologist',
      hospitalId: 'h_lifeline',
      experienceYears: 14,
      rating: 4.8,
      area: 'Wanowrie',
      city: 'Pune',
      languages: ['Marathi', 'Hindi', 'English'],
      fee: 750,
    },
    {
      id: 'd_mehta',
      name: 'Dr. Pooja Mehta',
      specialization: 'Gynecologist',
      hospitalId: 'h_citycare',
      experienceYears: 9,
      rating: 4.5,
      area: 'Camp',
      city: 'Pune',
      languages: ['English', 'Hindi'],
      fee: 700,
    },
    {
      id: 'd_sathe',
      name: 'Dr. Harshvardhan Sathe',
      specialization: 'ENT',
      hospitalId: 'h_aarogya',
      experienceYears: 11,
      rating: 4.6,
      area: 'Kothrud',
      city: 'Pune',
      languages: ['Marathi', 'Hindi', 'English'],
      fee: 500,
    },
    {
      id: 'd_menon',
      name: 'Dr. Siddharth Menon',
      specialization: 'Neurologist',
      hospitalId: 'h_sahyadri',
      experienceYears: 19,
      rating: 4.9,
      area: 'Deccan',
      city: 'Pune',
      languages: ['English', 'Hindi'],
      fee: 1200,
    },
    {
      id: 'd_phadke',
      name: 'Dr. Pallavi Phadke',
      specialization: 'Neurologist',
      hospitalId: 'h_orbit',
      experienceYears: 13,
      rating: 4.7,
      area: 'Hadapsar',
      city: 'Pune',
      languages: ['English', 'Marathi'],
      fee: 1050,
    },
  ];

  // Generate 9 slots per doctor across next 5 days (10:00 - 17:00 in 30-min steps)
  const timesPool = ['10:00', '10:30', '11:00', '11:30', '12:00', '14:00', '14:30', '15:30', '16:30'];
  const slots: Slot[] = [];
  doctors.forEach((doc, dIdx) => {
    for (let i = 0; i < 9; i++) {
      const dayOffset = i < 2 ? 0 : i < 4 ? 1 : i < 6 ? 2 : i < 8 ? 3 : 4;
      const time = timesPool[(i + dIdx) % timesPool.length];
      // ~3 pre-booked slots per doctor (skip slot 0 on d_deshpande and slot 1 on d_rao for Riya's seeded appts)
      const isSeededRiya =
        (doc.id === 'd_deshpande' && i === 0) || (doc.id === 'd_rao' && i === 2);
      const isPreBooked = isSeededRiya || i === 1 || i === 4 || i === 7;
      slots.push({
        id: `slot_${doc.id}_${i}`,
        doctorId: doc.id,
        date: addDaysIso(dayOffset),
        time,
        isBooked: isPreBooked,
      });
    }
  });

  const appointments: Appointment[] = [
    {
      id: 'apt_1001',
      refCode: 'APT-100142',
      patientId: 'u_riya',
      doctorId: 'd_deshpande',
      slotId: 'slot_d_deshpande_0',
      reason: 'Annual wellness check & mild asthma follow-up',
      status: 'confirmed',
      createdAt: hoursAgoIso(18),
    },
    {
      id: 'apt_1002',
      refCode: 'APT-100189',
      patientId: 'u_riya',
      doctorId: 'd_rao',
      slotId: 'slot_d_rao_2',
      reason: 'Routine ECG and blood pressure evaluation',
      status: 'pending',
      createdAt: hoursAgoIso(3),
    },
  ];

  const donorConfigs: Array<{ name: string; bg: BloodGroup; area: string; daysAgo: number; avail: boolean; ver: boolean }> = [
    { name: 'Aarav Kulkarni', bg: 'B+', area: 'Kondhwa', daysAgo: 120, avail: true, ver: true },
    { name: 'Pranali Shinde', bg: 'B+', area: 'Wanowrie', daysAgo: 145, avail: true, ver: true },
    { name: 'Omkar More', bg: 'B+', area: 'Camp', daysAgo: 98, avail: true, ver: true },
    { name: 'Tanvi Gore', bg: 'B+', area: 'Hadapsar', daysAgo: 45, avail: true, ver: true },
    { name: 'Rutuja Pawar', bg: 'B+', area: 'Deccan', daysAgo: 170, avail: true, ver: false },
    { name: 'Siddhesh Sawant', bg: 'O+', area: 'Kondhwa', daysAgo: 130, avail: true, ver: true },
    { name: 'Kunal Deshmukh', bg: 'O+', area: 'Swargate', daysAgo: 110, avail: true, ver: true },
    { name: 'Pallavi Jagtap', bg: 'O+', area: 'Kothrud', daysAgo: 185, avail: true, ver: true },
    { name: 'Mayur Kale', bg: 'O+', area: 'Baner', daysAgo: 62, avail: true, ver: true },
    { name: 'Shruti Bhosale', bg: 'O+', area: 'Viman Nagar', daysAgo: 155, avail: false, ver: true },
    { name: 'Aditya Dixit', bg: 'A+', area: 'Kondhwa', daysAgo: 140, avail: true, ver: true },
    { name: 'Nandini Oak', bg: 'A+', area: 'Deccan', daysAgo: 105, avail: true, ver: true },
    { name: 'Vaibhav Mane', bg: 'A+', area: 'Hadapsar', daysAgo: 200, avail: true, ver: false },
    { name: 'Gauri Patwardhan', bg: 'A+', area: 'Kothrud', daysAgo: 30, avail: true, ver: true },
    { name: 'Rohan Chitale', bg: 'O-', area: 'Kondhwa', daysAgo: 160, avail: true, ver: true },
    { name: 'Meghna Tambe', bg: 'O-', area: 'Camp', daysAgo: 115, avail: true, ver: true },
    { name: 'Yashwant Rane', bg: 'O-', area: 'Swargate', daysAgo: 70, avail: true, ver: true },
    { name: 'Sanket Phadke', bg: 'B-', area: 'Wanowrie', daysAgo: 135, avail: true, ver: true },
    { name: 'Ananya Gokhale', bg: 'B-', area: 'Deccan', daysAgo: 95, avail: true, ver: true },
    { name: 'Deepak Salvi', bg: 'A-', area: 'Baner', daysAgo: 150, avail: true, ver: true },
    { name: 'Komal Suryawanshi', bg: 'A-', area: 'Viman Nagar', daysAgo: 25, avail: true, ver: true },
    { name: 'Pratiksha Kadam', bg: 'AB+', area: 'Hadapsar', daysAgo: 180, avail: true, ver: true },
    { name: 'Vivek Shirke', bg: 'AB+', area: 'Camp', daysAgo: 112, avail: false, ver: true },
    { name: 'Swapnil Lonkar', bg: 'AB-', area: 'Swargate', daysAgo: 190, avail: true, ver: true },
  ];

  const donors: Donor[] = donorConfigs.map((d, idx) => ({
    id: `donor_${idx + 1}`,
    name: d.name,
    bloodGroup: d.bg,
    area: d.area,
    city: 'Pune',
    phone: `98234001${String(idx + 1).padStart(2, '0')}`,
    available: d.avail,
    lastDonated: daysAgoIso(d.daysAgo),
    verified: d.ver,
  }));

  const providerDirectory: ProviderEntry[] = [
    {
      id: 'pe_1',
      name: 'Red Drop Blood Bank',
      assistanceType: 'blood',
      area: 'Swargate',
      city: 'Pune',
      phone: '02024441009',
      available: true,
      verified: true,
      description: '24x7 blood components, platelet separation, and cross-matching.',
    },
    {
      id: 'pe_2',
      name: 'Sanjeevani Blood Centre',
      assistanceType: 'blood',
      area: 'Kondhwa',
      city: 'Pune',
      phone: '02026831099',
      available: true,
      verified: true,
      description: 'Hospital-integrated blood bank serving Kondhwa and Wanowrie.',
    },
    {
      id: 'pe_3',
      name: 'HealWell Pharmacy & Medical Store',
      assistanceType: 'medicine',
      area: 'Kondhwa',
      city: 'Pune',
      phone: '02026831010',
      available: true,
      verified: true,
      description: '24x7 prescription medicine fulfillment and insulin cold-chain storage.',
    },
    {
      id: 'pe_4',
      name: 'JanAushadhi Community Pharmacy',
      assistanceType: 'medicine',
      area: 'Kothrud',
      city: 'Pune',
      phone: '02025438811',
      available: true,
      verified: true,
      description: 'Affordable generic medicines and essential chronic-care refills.',
    },
    {
      id: 'pe_5',
      name: 'Deccan Medico 24x7',
      assistanceType: 'medicine',
      area: 'Deccan',
      city: 'Pune',
      phone: '02025672233',
      available: true,
      verified: true,
      description: 'Critical care oncology, cardiac, and emergency medications.',
    },
    {
      id: 'pe_6',
      name: 'PranaCare Oxygen & Respiratory Hub',
      assistanceType: 'other',
      area: 'Camp',
      city: 'Pune',
      phone: '02026134455',
      available: true,
      verified: true,
      description: 'Portable oxygen concentrators, cylinders, and nebulizer rentals.',
    },
    {
      id: 'pe_7',
      name: 'Pune Seva Medical Aid NGO',
      assistanceType: 'other',
      area: 'Swargate',
      city: 'Pune',
      phone: '02024447788',
      available: true,
      verified: true,
      description: 'Subsidized wheelchairs, walkers, hospital beds, and diagnostic aid.',
    },
    {
      id: 'pe_8',
      name: 'Hadapsar Care Relief Trust',
      assistanceType: 'other',
      area: 'Hadapsar',
      city: 'Pune',
      phone: '02026895566',
      available: true,
      verified: false,
      description: 'Community volunteer medical aid and post-discharge equipment support.',
    },
  ];

  const passports: HealthPassport[] = [
    {
      userId: 'u_riya',
      bloodGroup: 'B+',
      allergies: ['Penicillin', 'Dust mites'],
      conditions: ['Mild Asthma'],
      emergencyContacts: [
        { name: 'Vikram Sharma', phone: '9823099001', relation: 'Brother' },
      ],
      medications: ['Salbutamol inhaler (PRN)'],
      shareOnSos: true,
    },
    {
      userId: 'u_arjun',
      bloodGroup: 'O+',
      allergies: ['Sulfa drugs'],
      conditions: ['Stage 1 Hypertension'],
      emergencyContacts: [
        { name: 'Sneha Patil', phone: '9823099002', relation: 'Spouse' },
      ],
      medications: ['Amlodipine 5mg daily'],
      shareOnSos: true,
    },
  ];

  const assistanceRequests: AssistanceRequest[] = [
    {
      id: 'ar_1',
      userId: 'u_arjun',
      type: 'blood',
      bloodGroup: 'B+',
      city: 'Pune',
      area: 'Kondhwa',
      details: '2 units of B+ packed red cells needed before 6 PM at Sanjeevani Multispeciality Hospital.',
      urgency: 'urgent',
      contactPhone: '9823011002',
      status: 'open',
      createdAt: hoursAgoIso(1.5),
      updatedAt: hoursAgoIso(1.5),
    },
    {
      id: 'ar_2',
      userId: 'u_riya',
      type: 'medicine',
      city: 'Pune',
      area: 'Kondhwa',
      details: 'Need Budesonide 200mcg inhaler refill delivered near NIBM Road.',
      urgency: 'normal',
      contactPhone: '9823011001',
      status: 'open',
      createdAt: hoursAgoIso(4),
      updatedAt: hoursAgoIso(4),
    },
    {
      id: 'ar_3',
      userId: 'u_arjun',
      type: 'other',
      city: 'Pune',
      area: 'Hadapsar',
      details: 'Portable pulse oximeter and BP monitor needed for post-op recovery for 5 days.',
      urgency: 'normal',
      contactPhone: '9823011002',
      status: 'open',
      createdAt: hoursAgoIso(7),
      updatedAt: hoursAgoIso(7),
    },
    {
      id: 'ar_4',
      userId: 'u_riya',
      type: 'medicine',
      city: 'Pune',
      area: 'Wanowrie',
      details: 'Insulin glargine cartridge cold-chain delivery for senior family member.',
      urgency: 'urgent',
      contactPhone: '9823011001',
      status: 'accepted',
      acceptedBy: 'h_sanjeevani',
      acceptedByName: 'Sanjeevani Multispeciality Hospital',
      createdAt: hoursAgoIso(12),
      updatedAt: hoursAgoIso(8),
    },
    {
      id: 'ar_5',
      userId: 'u_arjun',
      type: 'blood',
      bloodGroup: 'O+',
      city: 'Pune',
      area: 'Deccan',
      details: '1 unit O+ blood arranged for planned orthopedic procedure.',
      urgency: 'normal',
      contactPhone: '9823011002',
      status: 'fulfilled',
      acceptedBy: 'h_sanjeevani',
      acceptedByName: 'Sanjeevani Multispeciality Hospital',
      createdAt: hoursAgoIso(48),
      updatedAt: hoursAgoIso(30),
    },
  ];

  const supportRequests: SupportRequest[] = [
    {
      id: 'sr_1',
      userId: 'u_riya',
      type: 'transport',
      details: 'Need wheelchair-accessible ride from Kondhwa to Sanjeevani Hospital for morning consultation.',
      pickupArea: 'Kondhwa',
      destinationArea: 'Kondhwa',
      destinationHospitalId: 'h_sanjeevani',
      scheduledAt: `${addDaysIso(1)} 09:30`,
      wheelchairNeeded: true,
      urgency: 'urgent',
      status: 'open',
      createdAt: hoursAgoIso(2),
      updatedAt: hoursAgoIso(2),
    },
    {
      id: 'sr_2',
      userId: 'u_arjun',
      type: 'transport',
      details: 'Hospital discharge drop from Orbit Ortho Hospital Hadapsar to home.',
      pickupArea: 'Hadapsar',
      destinationArea: 'Wanowrie',
      destinationHospitalId: 'h_orbit',
      scheduledAt: `${addDaysIso(1)} 14:00`,
      wheelchairNeeded: false,
      urgency: 'normal',
      status: 'open',
      createdAt: hoursAgoIso(5),
      updatedAt: hoursAgoIso(5),
    },
    {
      id: 'sr_3',
      userId: 'u_arjun',
      type: 'supplies',
      details: 'Need sterile dressing kit, thermometer, and crutches delivered.',
      address: 'Magarpatta City Gate 2, Hadapsar, Pune',
      pickupArea: 'Hadapsar',
      urgency: 'normal',
      status: 'open',
      createdAt: hoursAgoIso(9),
      updatedAt: hoursAgoIso(9),
    },
    {
      id: 'sr_4',
      userId: 'u_riya',
      type: 'elderly_care',
      details: '2-hour companion support for elderly grandparent during clinic blood draw.',
      address: 'NIBM Road, Kondhwa, Pune',
      pickupArea: 'Kondhwa',
      scheduledAt: `${addDaysIso(2)} 10:30`,
      urgency: 'normal',
      status: 'open',
      createdAt: hoursAgoIso(11),
      updatedAt: hoursAgoIso(11),
    },
    {
      id: 'sr_5',
      userId: 'u_riya',
      type: 'transport',
      details: 'Escort transport from Kondhwa to Sahyadri Heart Centre, Deccan for ECG check.',
      pickupArea: 'Kondhwa',
      destinationArea: 'Deccan',
      destinationHospitalId: 'h_sahyadri',
      scheduledAt: `${addDaysIso(0)} 11:00`,
      wheelchairNeeded: false,
      urgency: 'normal',
      status: 'in_progress',
      volunteerId: 'u_sameer',
      createdAt: hoursAgoIso(6),
      updatedAt: hoursAgoIso(0.5),
    },
    {
      id: 'sr_6',
      userId: 'u_arjun',
      type: 'supplies',
      details: 'Delivered nebulizer mask and saline vials to Hadapsar.',
      address: 'Hadapsar, Pune',
      pickupArea: 'Hadapsar',
      status: 'completed',
      volunteerId: 'u_sameer',
      rating: 5,
      feedback: 'Very prompt and helpful, arrived within 25 minutes.',
      createdAt: hoursAgoIso(36),
      updatedAt: hoursAgoIso(32),
    },
    {
      id: 'sr_7',
      userId: 'u_riya',
      type: 'elderly_care',
      details: 'Accompanied senior citizen for physiotherapy session in Wanowrie.',
      address: 'Wanowrie, Pune',
      pickupArea: 'Wanowrie',
      status: 'completed',
      volunteerId: 'u_neha',
      rating: 5,
      feedback: 'Extremely kind and patient throughout the visit.',
      createdAt: hoursAgoIso(60),
      updatedAt: hoursAgoIso(55),
    },
    {
      id: 'sr_8',
      userId: 'u_arjun',
      type: 'transport',
      details: 'Morning drop to CityCare Hospital Camp for diagnostic lab work.',
      pickupArea: 'Hadapsar',
      destinationArea: 'Camp',
      destinationHospitalId: 'h_citycare',
      status: 'completed',
      volunteerId: 'u_sameer',
      rating: 4,
      feedback: 'Smooth and safe ride.',
      createdAt: hoursAgoIso(84),
      updatedAt: hoursAgoIso(80),
    },
  ];

  const notifications: Notification[] = [
    {
      id: 'notif_1',
      userId: 'u_riya',
      message: 'Your appointment APT-100142 with Dr. Anjali Deshpande is Confirmed.',
      read: false,
      createdAt: hoursAgoIso(4),
    },
    {
      id: 'notif_2',
      userId: 'u_riya',
      message: 'Volunteer Sameer Joshi is on the way for your hospital transport.',
      read: false,
      createdAt: hoursAgoIso(0.5),
    },
    {
      id: 'notif_3',
      userId: 'u_meera',
      message: 'New pending appointment APT-100189 for Dr. Rajesh Rao at Sanjeevani.',
      read: false,
      createdAt: hoursAgoIso(3),
    },
    {
      id: 'notif_4',
      userId: 'u_sameer',
      message: 'Urgent hospital transport request posted in Kondhwa (0.0 km away).',
      read: false,
      createdAt: hoursAgoIso(2),
    },
  ];

  const bloodStock: BloodStockMap = {
    h_sanjeevani: {
      'A+': 12,
      'A-': 4,
      'B+': 16,
      'B-': 1,
      'AB+': 6,
      'AB-': 2,
      'O+': 14,
      'O-': 2,
    },
  };

  const weeklyTrends: WeeklyTrendPoint[] = [
    { week: 'Wk 1', appointments: 18, assistance: 9, support: 11 },
    { week: 'Wk 2', appointments: 24, assistance: 12, support: 14 },
    { week: 'Wk 3', appointments: 21, assistance: 15, support: 16 },
    { week: 'Wk 4', appointments: 29, assistance: 14, support: 19 },
    { week: 'Wk 5', appointments: 34, assistance: 18, support: 22 },
    { week: 'Wk 6', appointments: 39, assistance: 21, support: 25 },
  ];

  return {
    users,
    passports,
    hospitals,
    doctors,
    slots,
    appointments,
    donors,
    providerDirectory,
    assistanceRequests,
    supportRequests,
    sosEvents: [],
    notifications,
    bloodStock,
    weeklyTrends,
  };
}

function readSync(): DbSchema {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as DbSchema;
    }
  } catch {
    // Fallback to seed if storage corrupted
  }
  const seeded = createSeedData();
  writeSync(seeded);
  return seeded;
}

function writeSync(data: DbSchema): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  window.dispatchEvent(new CustomEvent('careconnect_db_updated'));
}

function pushNotification(db: DbSchema, userId: string, message: string) {
  db.notifications.unshift({
    id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    userId,
    message,
    read: false,
    createdAt: new Date().toISOString(),
  });
}

export const db = {
  async resetDemoData(): Promise<DbSchema> {
    await delay(300);
    const seeded = createSeedData();
    writeSync(seeded);
    return seeded;
  },

  async getAll(): Promise<DbSchema> {
    await delay(300);
    return readSync();
  },

  async getUsers(): Promise<User[]> {
    await delay(280);
    return readSync().users;
  },

  async getUserById(id: string): Promise<User | undefined> {
    await delay(250);
    return readSync().users.find((u) => u.id === id);
  },

  async getHospitals(): Promise<Hospital[]> {
    await delay(300);
    return readSync().hospitals;
  },

  async getDoctors(): Promise<Doctor[]> {
    await delay(320);
    return readSync().doctors;
  },

  async getDoctorDetail(doctorId: string): Promise<{
    doctor: Doctor | undefined;
    hospital: Hospital | undefined;
    slots: Slot[];
  }> {
    await delay(320);
    const data = readSync();
    const doctor = data.doctors.find((d) => d.id === doctorId);
    const hospital = doctor ? data.hospitals.find((h) => h.id === doctor.hospitalId) : undefined;
    const slots = data.slots.filter((s) => s.doctorId === doctorId);
    return { doctor, hospital, slots };
  },

  async getAllSlots(): Promise<Slot[]> {
    await delay(250);
    return readSync().slots;
  },

  async bookAppointment(params: {
    patientId: string;
    doctorId: string;
    slotId: string;
    reason: string;
  }): Promise<Appointment> {
    await delay(380);
    const data = readSync();
    const slot = data.slots.find((s) => s.id === params.slotId);
    if (!slot) throw new Error('Slot not found.');
    if (slot.isBooked) throw new Error('This slot has already been booked. Please select another slot.');

    const doctor = data.doctors.find((d) => d.id === params.doctorId);
    if (!doctor) throw new Error('Doctor not found.');

    slot.isBooked = true;
    const refCode = `APT-${Math.floor(100200 + Math.random() * 899000)}`;
    const newApt: Appointment = {
      id: `apt_${Date.now()}`,
      refCode,
      patientId: params.patientId,
      doctorId: params.doctorId,
      slotId: params.slotId,
      reason: params.reason.trim() || 'General consultation',
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    data.appointments.unshift(newApt);

    const patient = data.users.find((u) => u.id === params.patientId);
    pushNotification(
      data,
      params.patientId,
      `Appointment ${refCode} booked with ${doctor.name} for ${slot.date} at ${slot.time}.`
    );

    const providers = data.users.filter(
      (u) => u.role === 'provider' && (!u.hospitalId || u.hospitalId === doctor.hospitalId)
    );
    providers.forEach((p) => {
      pushNotification(
        data,
        p.id,
        `New booking ${refCode} from ${patient?.name ?? 'Patient'} with ${doctor.name} (${slot.date} ${slot.time}).`
      );
    });

    writeSync(data);
    return newApt;
  },

  async getAppointmentDetail(appointmentId: string): Promise<{
    appointment: Appointment | undefined;
    doctor: Doctor | undefined;
    hospital: Hospital | undefined;
    slot: Slot | undefined;
  }> {
    await delay(300);
    const data = readSync();
    const appointment = data.appointments.find((a) => a.id === appointmentId);
    const doctor = appointment ? data.doctors.find((d) => d.id === appointment.doctorId) : undefined;
    const hospital = doctor ? data.hospitals.find((h) => h.id === doctor.hospitalId) : undefined;
    const slot = appointment ? data.slots.find((s) => s.id === appointment.slotId) : undefined;
    return { appointment, doctor, hospital, slot };
  },

  async getAppointmentsForPatient(patientId: string): Promise<Appointment[]> {
    await delay(320);
    return readSync().appointments.filter((a) => a.patientId === patientId);
  },

  async getAppointmentsForHospital(hospitalId: string): Promise<Appointment[]> {
    await delay(320);
    const data = readSync();
    const docIds = new Set(data.doctors.filter((d) => d.hospitalId === hospitalId).map((d) => d.id));
    return data.appointments.filter((a) => docIds.has(a.doctorId));
  },

  async updateAppointmentStatus(appointmentId: string, status: AppointmentStatus): Promise<Appointment> {
    await delay(340);
    const data = readSync();
    const apt = data.appointments.find((a) => a.id === appointmentId);
    if (!apt) throw new Error('Appointment not found.');
    apt.status = status;

    if (status === 'cancelled') {
      const slot = data.slots.find((s) => s.id === apt.slotId);
      if (slot) slot.isBooked = false;
    }

    const doctor = data.doctors.find((d) => d.id === apt.doctorId);
    pushNotification(
      data,
      apt.patientId,
      `Appointment ${apt.refCode} with ${doctor?.name ?? 'Doctor'} is now ${status}.`
    );

    writeSync(data);
    return apt;
  },

  async getDonors(): Promise<Donor[]> {
    await delay(300);
    return readSync().donors;
  },

  async notifyDonor(donorId: string, requesterName: string): Promise<void> {
    await delay(320);
    const data = readSync();
    const donor = data.donors.find((d) => d.id === donorId);
    if (!donor) return;
    const currentPatient = data.users.find((u) => u.name === requesterName);
    if (currentPatient) {
      pushNotification(
        data,
        currentPatient.id,
        `Donation alert sent to ${donor.name} (${donor.bloodGroup}, ${donor.area}).`
      );
    }
    writeSync(data);
  },

  async getProviderDirectory(): Promise<ProviderEntry[]> {
    await delay(300);
    return readSync().providerDirectory;
  },

  async getAssistanceRequests(): Promise<AssistanceRequest[]> {
    await delay(320);
    return readSync().assistanceRequests;
  },

  async createAssistanceRequest(input: {
    userId: string;
    type: 'blood' | 'medicine' | 'other';
    bloodGroup?: BloodGroup;
    area: string;
    urgency: UrgencyLevel;
    details: string;
    contactPhone: string;
  }): Promise<AssistanceRequest> {
    await delay(360);
    const data = readSync();
    const now = new Date().toISOString();
    const req: AssistanceRequest = {
      id: `ar_${Date.now()}`,
      userId: input.userId,
      type: input.type,
      bloodGroup: input.type === 'blood' ? input.bloodGroup : undefined,
      city: 'Pune',
      area: input.area,
      details: input.details,
      urgency: input.urgency,
      contactPhone: input.contactPhone,
      status: 'open',
      createdAt: now,
      updatedAt: now,
    };
    data.assistanceRequests.unshift(req);

    pushNotification(
      data,
      input.userId,
      `Your ${input.type} assistance request (${input.area}) has been submitted.`
    );
    data.users
      .filter((u) => u.role === 'provider')
      .forEach((p) =>
        pushNotification(
          data,
          p.id,
          `New ${input.urgency.toUpperCase()} ${input.type} request in ${input.area}.`
        )
      );

    writeSync(data);
    return req;
  },

  async updateAssistanceRequestStatus(
    id: string,
    status: 'accepted' | 'fulfilled',
    actorId: string,
    actorName: string
  ): Promise<AssistanceRequest> {
    await delay(340);
    const data = readSync();
    const item = data.assistanceRequests.find((r) => r.id === id);
    if (!item) throw new Error('Request not found.');
    item.status = status;
    item.acceptedBy = actorId;
    item.acceptedByName = actorName;
    item.updatedAt = new Date().toISOString();

    pushNotification(
      data,
      item.userId,
      `Your ${item.type} request in ${item.area} was marked ${status} by ${actorName}.`
    );
    writeSync(data);
    return item;
  },

  async getSupportRequests(): Promise<SupportRequest[]> {
    await delay(320);
    return readSync().supportRequests;
  },

  async createSupportRequest(input: {
    userId: string;
    type: 'transport' | 'supplies' | 'elderly_care';
    details: string;
    pickupArea?: string;
    destinationArea?: string;
    destinationHospitalId?: string;
    address?: string;
    scheduledAt?: string;
    wheelchairNeeded?: boolean;
    urgency?: UrgencyLevel;
  }): Promise<SupportRequest> {
    await delay(360);
    const data = readSync();
    const now = new Date().toISOString();
    const req: SupportRequest = {
      id: `sr_${Date.now()}`,
      userId: input.userId,
      type: input.type,
      details: input.details,
      pickupArea: input.pickupArea || 'Kondhwa',
      destinationArea: input.destinationArea,
      destinationHospitalId: input.destinationHospitalId,
      address: input.address,
      scheduledAt: input.scheduledAt,
      wheelchairNeeded: input.wheelchairNeeded,
      urgency: input.urgency || 'normal',
      status: 'open',
      createdAt: now,
      updatedAt: now,
    };
    data.supportRequests.unshift(req);

    pushNotification(data, input.userId, `Community ${input.type.replace('_', ' ')} request posted.`);
    data.users
      .filter((u) => u.role === 'volunteer')
      .forEach((v) =>
        pushNotification(
          data,
          v.id,
          `New ${input.type.replace('_', ' ')} request in ${req.pickupArea}.`
        )
      );

    writeSync(data);
    return req;
  },

  async updateSupportRequestStatus(
    id: string,
    status: SupportRequestStatus,
    volunteerId?: string
  ): Promise<{ request: SupportRequest; unlockedBadges: string[]; pointsAwarded: number }> {
    await delay(360);
    const data = readSync();
    const item = data.supportRequests.find((r) => r.id === id);
    if (!item) throw new Error('Support request not found.');

    const prevStatus = item.status;
    item.status = status;
    item.updatedAt = new Date().toISOString();
    if (volunteerId) {
      item.volunteerId = volunteerId;
    }

    let pointsAwarded = 0;
    const unlockedBadges: string[] = [];
    const vol = data.users.find((u) => u.id === (volunteerId || item.volunteerId));

    if (vol) {
      if (prevStatus === 'open' && status === 'accepted') {
        pointsAwarded += 10;
      } else if (status === 'completed' && prevStatus !== 'completed') {
        pointsAwarded += 50;
        if (item.urgency === 'urgent' || item.urgency === 'emergency') {
          pointsAwarded += 25;
        }
      }

      vol.points = (vol.points || 0) + pointsAwarded;
      const completedCount = data.supportRequests.filter(
        (r) => r.volunteerId === vol.id && r.status === 'completed'
      ).length;
      const existing = new Set(vol.badges || []);
      const checkBadge = (name: string, reqCount: number) => {
        if (completedCount >= reqCount && !existing.has(name)) {
          existing.add(name);
          unlockedBadges.push(name);
        }
      };
      checkBadge('First Responder', 1);
      checkBadge('Lifesaver', 5);
      checkBadge('Community Hero', 10);
      vol.badges = Array.from(existing);
    }

    const label =
      status === 'accepted'
        ? `accepted by ${vol?.name ?? 'a volunteer'}`
        : status === 'in_progress'
        ? `now in progress (${vol?.name ?? 'Volunteer'} is on the way)`
        : 'marked completed';
    pushNotification(
      data,
      item.userId,
      `Your ${item.type.replace('_', ' ')} request is ${label}.`
    );

    // Also update any matching SOS event if emergency
    if (item.urgency === 'emergency') {
      const latestSos = data.sosEvents.find((s) => s.userId === item.userId && s.status !== 'resolved');
      if (latestSos) {
        latestSos.status = status === 'accepted' ? 'accepted' : status === 'in_progress' ? 'en_route' : 'resolved';
      }
    }

    writeSync(data);
    return { request: item, unlockedBadges, pointsAwarded };
  },

  async rateSupportRequest(id: string, rating: number, feedback: string): Promise<SupportRequest> {
    await delay(340);
    const data = readSync();
    const item = data.supportRequests.find((r) => r.id === id);
    if (!item) throw new Error('Request not found.');
    item.rating = rating;
    item.feedback = feedback;
    item.updatedAt = new Date().toISOString();

    if (item.volunteerId) {
      const vol = data.users.find((u) => u.id === item.volunteerId);
      if (vol) {
        const count = vol.ratingCount || 0;
        const avg = vol.ratingAvg || 5;
        const newCount = count + 1;
        vol.ratingAvg = Math.round(((avg * count + rating) / newCount) * 10) / 10;
        vol.ratingCount = newCount;
        if (rating === 5) {
          vol.points = (vol.points || 0) + 20;
        }
        pushNotification(
          data,
          vol.id,
          `You received a ${rating}-star rating${rating === 5 ? ' (+20 bonus pts)' : ''}!`
        );
      }
    }

    writeSync(data);
    return item;
  },

  async getPassport(userId: string): Promise<HealthPassport> {
    await delay(280);
    const data = readSync();
    const found = data.passports.find((p) => p.userId === userId);
    if (found) return found;
    return {
      userId,
      bloodGroup: 'O+',
      allergies: [],
      conditions: [],
      emergencyContacts: [],
      medications: [],
      shareOnSos: true,
    };
  },

  async savePassport(passport: HealthPassport): Promise<HealthPassport> {
    await delay(340);
    const data = readSync();
    const idx = data.passports.findIndex((p) => p.userId === passport.userId);
    if (idx >= 0) data.passports[idx] = passport;
    else data.passports.push(passport);
    writeSync(data);
    return passport;
  },

  async getBloodStock(hospitalId: string): Promise<Record<BloodGroup, number>> {
    await delay(260);
    const data = readSync();
    return (
      data.bloodStock[hospitalId] || {
        'A+': 8,
        'A-': 3,
        'B+': 10,
        'B-': 2,
        'AB+': 5,
        'AB-': 1,
        'O+': 12,
        'O-': 2,
      }
    );
  },

  async updateBloodStock(
    hospitalId: string,
    group: BloodGroup,
    units: number
  ): Promise<Record<BloodGroup, number>> {
    await delay(260);
    const data = readSync();
    if (!data.bloodStock[hospitalId]) {
      data.bloodStock[hospitalId] = {
        'A+': 8,
        'A-': 3,
        'B+': 10,
        'B-': 2,
        'AB+': 5,
        'AB-': 1,
        'O+': 12,
        'O-': 2,
      };
    }
    data.bloodStock[hospitalId][group] = Math.max(0, units);
    writeSync(data);
    return data.bloodStock[hospitalId];
  },

  async triggerSos(params: {
    userId: string;
    kind: string;
    lat: number;
    lng: number;
  }): Promise<{
    event: SosEvent;
    nearestHospitals: Array<Hospital & { distanceKm: number }>;
  }> {
    await delay(350);
    const data = readSync();
    const user = data.users.find((u) => u.id === params.userId);
    const passport = data.passports.find((p) => p.userId === params.userId);

    const event: SosEvent = {
      id: `sos_${Date.now()}`,
      userId: params.userId,
      kind: params.kind,
      lat: params.lat,
      lng: params.lng,
      createdAt: new Date().toISOString(),
      status: 'alerted',
      passportSnapshot: passport?.shareOnSos ? passport : undefined,
    };
    data.sosEvents.unshift(event);

    const passportNote =
      passport?.shareOnSos
        ? ` | Blood: ${passport.bloodGroup}${passport.allergies.length ? `, Allergies: ${passport.allergies.join(', ')}` : ''}`
        : '';

    const now = new Date().toISOString();
    // Create emergency support request (pinned at top of Volunteer Dashboard)
    data.supportRequests.unshift({
      id: `sr_sos_${Date.now()}`,
      userId: params.userId,
      type: 'transport',
      details: `EMERGENCY SOS (${params.kind}) for ${user?.name ?? 'Patient'} near ${user?.area ?? 'Pune'}${passportNote}`,
      pickupArea: user?.area || 'Kondhwa',
      destinationArea: 'Kondhwa',
      destinationHospitalId: 'h_sanjeevani',
      urgency: 'emergency',
      status: 'open',
      createdAt: now,
      updatedAt: now,
    });

    // Create emergency assistance request (pinned at top of Provider Dashboard)
    data.assistanceRequests.unshift({
      id: `ar_sos_${Date.now()}`,
      userId: params.userId,
      type: 'other',
      city: 'Pune',
      area: user?.area || 'Kondhwa',
      details: `EMERGENCY SOS (${params.kind}) triggered by ${user?.name ?? 'Patient'}${passportNote}`,
      urgency: 'emergency',
      contactPhone: user?.phone || '9823011001',
      status: 'open',
      createdAt: now,
      updatedAt: now,
    });

    // Alert all volunteers & providers
    data.users
      .filter((u) => u.role === 'volunteer' || u.role === 'provider')
      .forEach((responder) => {
        pushNotification(
          data,
          responder.id,
          `EMERGENCY SOS: ${params.kind} reported by ${user?.name ?? 'Patient'} in ${user?.area ?? 'Pune'}!`
        );
      });

    pushNotification(
      data,
      params.userId,
      `SOS alert dispatched to nearby volunteers and hospitals for ${params.kind}.`
    );

    const nearestHospitals = data.hospitals
      .filter((h) => h.open24x7 && h.type === 'hospital')
      .map((h) => ({
        ...h,
        distanceKm: getDistanceKm(params.lat, params.lng, h.lat, h.lng),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 3);

    writeSync(data);
    return { event, nearestHospitals };
  },

  async getNotifications(userId: string): Promise<Notification[]> {
    await delay(180);
    return readSync().notifications.filter((n) => n.userId === userId);
  },

  async markNotificationRead(id: string): Promise<void> {
    await delay(150);
    const data = readSync();
    const n = data.notifications.find((item) => item.id === id);
    if (n) n.read = true;
    writeSync(data);
  },

  async markAllNotificationsRead(userId: string): Promise<void> {
    await delay(180);
    const data = readSync();
    data.notifications.forEach((n) => {
      if (n.userId === userId) n.read = true;
    });
    writeSync(data);
  },

  async getWeeklyTrends(): Promise<WeeklyTrendPoint[]> {
    await delay(220);
    return readSync().weeklyTrends;
  },
};
