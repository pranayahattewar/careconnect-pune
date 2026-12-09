import { BloodGroup, ChatAction, Doctor, Language, Specialization, UserRole } from '../types';
import { SPECIALIZATIONS } from '../utils/blood';

export interface SymptomResult {
  specialist: Specialization;
  reason: string;
  isEmergency: boolean;
  redFlagReason?: string;
}

const RED_FLAG_KEYWORDS = [
  'chest pain',
  'chest tightness',
  'difficulty breathing',
  'shortness of breath',
  'can\'t breathe',
  'cannot breathe',
  'severe bleeding',
  'heavy bleeding',
  'unconscious',
  'passed out',
  'fainted',
  'stroke',
  'slurred speech',
  'face drooping',
  'paralysis',
  'heart attack',
];

function fallbackSymptomSpecialist(symptoms: string, lang: Language): SymptomResult {
  const lower = symptoms.toLowerCase();
  const isEmergency = RED_FLAG_KEYWORDS.some((kw) => lower.includes(kw));

  let specialist: Specialization = 'General Physician';
  let reason =
    lang === 'hi'
      ? 'आपके लक्षणों के प्रारंभिक मूल्यांकन के लिए सामान्य चिकित्सक उपयुक्त हैं।'
      : lang === 'mr'
      ? 'तुमच्या लक्षणांच्या प्राथमिक तपासणीसाठी जनरल फिजिशियन योग्य आहेत.'
      : 'A General Physician can evaluate your symptoms and guide next steps.';

  if (/(chest|heart|palpitation|bp|blood pressure|cardiac)/.test(lower)) {
    specialist = 'Cardiologist';
    reason =
      lang === 'hi'
        ? 'सीने या हृदय संबंधी लक्षणों के लिए हृदय रोग विशेषज्ञ से परामर्श लें।'
        : lang === 'mr'
        ? 'छाती किंवा हृदयाशी संबंधित लक्षणांसाठी हृदयरोगतज्ज्ञांचा सल्ला घ्या.'
        : 'Heart, chest, or blood pressure symptoms are best evaluated by a Cardiologist.';
  } else if (/(skin|rash|itch|acne|eczema|allergy spot)/.test(lower)) {
    specialist = 'Dermatologist';
    reason =
      lang === 'hi'
        ? 'त्वचा या चकत्ते संबंधी समस्या के लिए त्वचा विशेषज्ञ उपयुक्त हैं।'
        : lang === 'mr'
        ? 'त्वचा किंवा पुरळ संबंधित त्रासासाठी त्वचाविकारतज्ज्ञ योग्य आहेत.'
        : 'Skin rashes, itching, or dermatological concerns are treated by a Dermatologist.';
  } else if (/(child|baby|infant|toddler|kid|pediatric)/.test(lower)) {
    specialist = 'Pediatrician';
    reason =
      lang === 'hi'
        ? 'बच्चों के स्वास्थ्य संबंधी लक्षणों के लिए बाल रोग विशेषज्ञ से मिलें।'
        : lang === 'mr'
        ? 'लहान मुलांच्या आरोग्यासाठी बालरोगतज्ज्ञांचा सल्ला घ्या.'
        : 'Symptoms affecting infants or children should be assessed by a Pediatrician.';
  } else if (/(bone|joint|fracture|back pain|knee|spine|sprain|ortho)/.test(lower)) {
    specialist = 'Orthopedic';
    reason =
      lang === 'hi'
        ? 'हड्डी, जोड़ या कमर दर्द के लिए ऑर्थोपेडिक विशेषज्ञ से परामर्श लें।'
        : lang === 'mr'
        ? 'हाडे, सांधे किंवा कंबरदुखीसाठी अस्थिरोगतज्ज्ञांची मदत घ्या.'
        : 'Joint, bone, spine, or back pain is best evaluated by an Orthopedic specialist.';
  } else if (/(ear|nose|throat|sinus|tonsil|hearing|sore throat)/.test(lower)) {
    specialist = 'ENT';
    reason =
      lang === 'hi'
        ? 'कान, नाक या गले की समस्या के लिए ईएनटी विशेषज्ञ उपयुक्त हैं।'
        : lang === 'mr'
        ? 'कान, नाक किंवा घशाच्या त्रासासाठी ईएनटी तज्ज्ञांचा सल्ला घ्या.'
        : 'Ear, nose, throat, and sinus symptoms are handled by an ENT specialist.';
  } else if (/(headache|migraine|seizure|numbness|dizz|vertigo|nerve)/.test(lower)) {
    specialist = 'Neurologist';
    reason =
      lang === 'hi'
        ? 'सिरदर्द, चक्कर या सुन्नपन के लिए न्यूरोलॉजिस्ट से मिलें।'
        : lang === 'mr'
        ? 'डोकेदुखी, चक्कर किंवा बधिरपणासाठी न्युरोलॉजिस्टचा सल्ला घ्या.'
        : 'Migraines, dizziness, numbness, or nerve symptoms are evaluated by a Neurologist.';
  } else if (/(pregnan|period|menstrual|pcod|pcos|gynec)/.test(lower)) {
    specialist = 'Gynecologist';
    reason =
      lang === 'hi'
        ? 'स्त्री रोग या गर्भावस्था संबंधी परामर्श के लिए स्त्री रोग विशेषज्ञ से मिलें।'
        : lang === 'mr'
        ? 'स्त्रीरोग किंवा गर्भधारणेबाबतच्या सल्ल्यासाठी स्त्रीरोगतज्ज्ञांना भेटा.'
        : 'Reproductive health and pregnancy concerns are best handled by a Gynecologist.';
  }

  return {
    specialist,
    reason,
    isEmergency,
    redFlagReason: isEmergency
      ? lang === 'hi'
        ? 'गंभीर चेतावनी लक्षण पाए गए हैं। कृपया तुरंत आपातकालीन सहायता लें।'
        : lang === 'mr'
        ? 'गंभीर आणीबाणीची लक्षणे आढळली आहेत. कृपया त्वरित मदत घ्या.'
        : 'Potential emergency red-flag symptoms detected. Please seek immediate medical help.'
      : undefined,
  };
}

export async function analyzeSymptoms(symptoms: string, language: Language): Promise<SymptomResult> {
  try {
    const res = await fetch('/api/ai/symptom-specialist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symptoms, language }),
    });
    if (!res.ok) throw new Error('API fallback');
    const data = await res.json();
    const specialist = SPECIALIZATIONS.includes(data.specialist)
      ? (data.specialist as Specialization)
      : fallbackSymptomSpecialist(symptoms, language).specialist;
    const localEmergency = RED_FLAG_KEYWORDS.some((kw) => symptoms.toLowerCase().includes(kw));
    return {
      specialist,
      reason: data.reason,
      isEmergency: Boolean(data.isEmergency || localEmergency),
      redFlagReason: data.redFlagReason,
    };
  } catch {
    return fallbackSymptomSpecialist(symptoms, language);
  }
}

export async function checkRequestUrgency(
  details: string,
  type: string,
  language: Language
): Promise<{ urgency: 'normal' | 'urgent'; reason: string }> {
  try {
    const res = await fetch('/api/ai/urgency-check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ details, type, language }),
    });
    if (!res.ok) throw new Error('API fallback');
    const data = await res.json();
    return {
      urgency: data.urgency === 'urgent' ? 'urgent' : 'normal',
      reason: data.reason,
    };
  } catch {
    const lower = details.toLowerCase();
    const isUrgent = /(urgent|today|now|icu|surgery|emergency|immediate|asap|critical|accident|tonight)/.test(lower);
    return {
      urgency: isUrgent ? 'urgent' : 'normal',
      reason: isUrgent
        ? 'Detected time-sensitive terms indicating immediate medical coordination is needed.'
        : 'Standard timeline detected; marked as Normal priority.',
    };
  }
}

export async function draftAssistanceMessage(params: {
  type: 'blood' | 'medicine' | 'other';
  bloodGroup?: BloodGroup;
  area: string;
  urgency: string;
  notes?: string;
  language: Language;
}): Promise<string> {
  try {
    const res = await fetch('/api/ai/draft-message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) throw new Error('API fallback');
    const data = await res.json();
    if (data.message) return data.message;
    throw new Error('Empty draft');
  } catch {
    const urgencyLabel = params.urgency === 'urgent' ? 'Urgent' : 'Community';
    if (params.type === 'blood') {
      return `${urgencyLabel} request: Looking for ${params.bloodGroup || 'compatible'} blood donor support near ${params.area}, Pune. ${params.notes ? params.notes + ' ' : ''}Please reach out if available to donate or assist.`;
    }
    if (params.type === 'medicine') {
      return `${urgencyLabel} medicine request near ${params.area}, Pune: ${params.notes || 'Need assistance sourcing prescription medication.'} Thank you to any pharmacy or volunteer who can help.`;
    }
    return `${urgencyLabel} medical assistance needed in ${params.area}, Pune: ${params.notes || 'Seeking community healthcare support.'} Please contact if you can assist.`;
  }
}

export async function generateWeeklyInsight(
  stats: Record<string, unknown>,
  language: Language
): Promise<string> {
  try {
    const res = await fetch('/api/ai/weekly-insight', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stats, language }),
    });
    if (!res.ok) throw new Error('API fallback');
    const data = await res.json();
    if (data.insight) return data.insight;
    throw new Error('Empty insight');
  } catch {
    const topArea = (stats.topArea as string) || 'Kondhwa';
    const rate = (stats.fulfilmentRate as number) || 72;
    return `Demand peaked in ${topArea} this week with a ${rate}% community fulfilment rate; prioritizing local volunteer coverage there will reduce response times further.`;
  }
}

function fallbackCareBot(
  message: string,
  context: {
    role: UserRole;
    doctors: Doctor[];
    counts: { openAssistance: number; openSupport: number; pendingAppointments: number };
    language: Language;
  }
): { reply: string; actions: ChatAction[] } {
  const lower = message.toLowerCase();

  if (RED_FLAG_KEYWORDS.some((kw) => lower.includes(kw))) {
    return {
      reply:
        'This sounds like an urgent medical emergency. Stay calm, sit or rest safely, and call 108 or 112 immediately. You can also trigger CareConnect SOS now. (Not medical advice.)',
      actions: [{ type: 'sos', label: 'Trigger Emergency SOS', params: { kind: 'Chest pain' } }],
    };
  }

  const bloodMatch = lower.match(/\b(ab\+|ab-|a\+|a-|b\+|b-|o\+|o-)\b/i);
  if (bloodMatch || lower.includes('blood') || lower.includes('donor')) {
    const bg = bloodMatch ? (bloodMatch[1].toUpperCase() as BloodGroup) : 'B+';
    const isUrgent = lower.includes('urgent') || lower.includes('emergency') || lower.includes('now');
    return {
      reply: `I can help you start a ${isUrgent ? 'urgent ' : ''}${bg} blood request and match verified Pune donors right away. (Not medical advice.)`,
      actions: [
        {
          type: 'prefill_blood',
          label: `Start ${bg} blood request`,
          params: { bloodGroup: bg, urgency: isUrgent ? 'urgent' : 'normal' },
        },
        {
          type: 'navigate',
          label: 'Find Blood Donors',
          params: { path: '/assistance', tab: 'donors', bloodGroup: bg },
        },
      ],
    };
  }

  if (lower.includes('transport') || lower.includes('ride') || lower.includes('ambulance') || lower.includes('cab')) {
    return {
      reply: 'You can request volunteer hospital transportation in Community Help. I can pre-fill a transport request for you now.',
      actions: [
        {
          type: 'prefill_transport',
          label: 'Book hospital transport',
          params: { details: 'Hospital visit transportation needed' },
        },
      ],
    };
  }

  if (lower.includes('cardiolog') || lower.includes('heart')) {
    const doc = context.doctors.find((d) => d.specialization === 'Cardiologist');
    return {
      reply: 'We have verified Cardiologists available in Kondhwa and Deccan. You can filter doctors or book a slot directly.',
      actions: [
        {
          type: 'search_doctors',
          label: 'Open Cardiologists in Kondhwa',
          params: { specialization: 'Cardiologist', area: 'Kondhwa' },
        },
        ...(doc ? [{ type: 'book_doctor' as const, label: `Book ${doc.name}`, params: { doctorId: doc.id } }] : []),
      ],
    };
  }

  if (lower.includes('doctor') || lower.includes('appointment') || lower.includes('book') || lower.includes('care')) {
    const firstDoc = context.doctors[0];
    return {
      reply: 'Browse Pune hospitals and specialists by area, language, or symptoms on Find Care. Reminder: this is not medical advice.',
      actions: [
        { type: 'navigate', label: 'Find a Doctor', params: { path: '/care' } },
        ...(firstDoc ? [{ type: 'book_doctor' as const, label: `Book ${firstDoc.name}`, params: { doctorId: firstDoc.id } }] : []),
      ],
    };
  }

  if (context.role === 'volunteer' || lower.includes('what should i do') || lower.includes('task')) {
    return {
      reply: `There are currently ${context.counts.openSupport} open community tasks. Prioritize emergency or urgent requests closest to your area for bonus points.`,
      actions: [{ type: 'navigate', label: 'Open Volunteer Dashboard', params: { path: '/volunteer' } }],
    };
  }

  if (context.role === 'provider' || lower.includes('stock') || lower.includes('queue')) {
    return {
      reply: `You have ${context.counts.pendingAppointments} pending appointments and ${context.counts.openAssistance} open blood/medicine requests to review.`,
      actions: [{ type: 'navigate', label: 'Open Provider Dashboard', params: { path: '/provider' } }],
    };
  }

  return {
    reply:
      'CareConnect connects you with Pune doctors, compatible blood donors, and community volunteers. Choose a quick action below to get started. (Not medical advice.)',
    actions: [
      { type: 'navigate', label: 'Find Doctors', params: { path: '/care' } },
      { type: 'navigate', label: 'Request Assistance', params: { path: '/assistance' } },
      { type: 'navigate', label: 'Community Help', params: { path: '/community' } },
    ],
  };
}

export async function sendCareBotMessage(params: {
  message: string;
  history: Array<{ role: string; text: string }>;
  userName: string;
  role: UserRole;
  language: Language;
  doctors: Doctor[];
  counts: { openAssistance: number; openSupport: number; pendingAppointments: number };
}): Promise<{ reply: string; actions: ChatAction[] }> {
  try {
    const compactDoctors = params.doctors.map((d) => ({
      id: d.id,
      name: d.name,
      specialization: d.specialization,
      area: d.area,
    }));
    const res = await fetch('/api/ai/carebot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: params.message,
        history: params.history,
        context: {
          userName: params.userName,
          role: params.role,
          language: params.language,
          doctors: compactDoctors,
          counts: params.counts,
        },
      }),
    });
    if (!res.ok) throw new Error('CareBot API unavailable');
    const data = await res.json();
    return {
      reply: data.reply,
      actions: Array.isArray(data.actions) ? data.actions : [],
    };
  } catch {
    return fallbackCareBot(params.message, {
      role: params.role,
      doctors: params.doctors,
      counts: params.counts,
      language: params.language,
    });
  }
}
