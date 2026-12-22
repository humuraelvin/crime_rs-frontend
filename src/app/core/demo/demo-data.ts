/**
 * Seed data for demo mode.
 *
 * Demo mode replaces the Spring Boot backend with an in-browser data layer
 * (see DemoStoreService / DemoApiService). Everything here is realistic but
 * fictional and lives only in the visitor's localStorage.
 */

export type DemoRole = 'CITIZEN' | 'POLICE_OFFICER' | 'ADMIN';

export interface DemoUser {
  id: number;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  phoneNumber: string;
  address: string;
  role: DemoRole;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  enabled: boolean;
  emailNotifications: boolean;
  smsNotifications: boolean;
  mfaEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DemoDepartment {
  id: number;
  name: string;
  description: string;
  location: string;
  contactInfo: string;
  createdAt: string;
  updatedAt: string;
}

export interface DemoOfficer {
  id: number;
  userId: number;
  badgeNumber: string;
  departmentId: number;
  rank: string;
  specialization: string;
  contactInfo: string;
  jurisdiction: string;
  createdAt: string;
  updatedAt: string;
}

export interface DemoComment {
  id: number;
  content: string;
  authorId: number;
  authorName: string;
  createdAt: string;
}

export interface DemoEvidence {
  id: number;
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  uploadedAt: string;
  uploadedById: number;
}

export interface DemoComplaint {
  id: number;
  userId: number;
  crimeType: string;
  description: string;
  location: string;
  status: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  priorityScore: number;
  assignedOfficerId: number | null;
  createdAt: string;
  updatedAt: string;
  comments: DemoComment[];
  evidences: DemoEvidence[];
}

export interface DemoSystemSettings {
  id: number;
  emailNotificationsEnabled: boolean;
  smsNotificationsEnabled: boolean;
  maintenanceMode: boolean;
  systemVersion: string;
  maxFileUploadSize: number;
  allowedFileTypes: string[];
  autoAssignComplaints: boolean;
  defaultPriorityLevel: string;
  retentionPeriodDays: number;
  updatedAt: string;
}

export interface DemoDb {
  version: number;
  seededAt: string;
  users: DemoUser[];
  departments: DemoDepartment[];
  officers: DemoOfficer[];
  complaints: DemoComplaint[];
  settings: DemoSystemSettings;
  nextId: { [table: string]: number };
}

/** Bump when the seed changes so existing visitors get fresh data. */
export const DEMO_DB_VERSION = 3;

export const DEMO_ACCOUNTS = [
  { role: 'CITIZEN' as DemoRole, email: 'citizen@demo.gov', password: 'demo1234', label: 'Citizen', blurb: 'Report incidents and track your cases' },
  { role: 'POLICE_OFFICER' as DemoRole, email: 'officer@demo.gov', password: 'demo1234', label: 'Police officer', blurb: 'Work assigned complaints and update status' },
  { role: 'ADMIN' as DemoRole, email: 'admin@demo.gov', password: 'demo1234', label: 'Administrator', blurb: 'Assign officers, manage departments and users' }
];

export const PRIORITY_SCORE: Record<string, number> = { LOW: 2, MEDIUM: 5, HIGH: 8, CRITICAL: 10 };

const daysAgo = (days: number, hour = 9, minute = 0): string => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};

const user = (
  id: number, firstName: string, lastName: string, email: string, role: DemoRole,
  phone: string, address: string, created: number
): DemoUser => ({
  id, firstName, lastName,
  username: email.split('@')[0],
  email, phoneNumber: phone, address, role,
  status: 'ACTIVE', enabled: true,
  emailNotifications: true, smsNotifications: role !== 'CITIZEN',
  mfaEnabled: false,
  createdAt: daysAgo(created), updatedAt: daysAgo(created)
});

const comment = (id: number, authorId: number, authorName: string, content: string, created: number, hour = 10): DemoComment => ({
  id, authorId, authorName, content, createdAt: daysAgo(created, hour)
});

const evidence = (id: number, fileName: string, asset: string, uploadedById: number, created: number): DemoEvidence => ({
  id, fileName,
  fileUrl: `/assets/demo/${asset}`,
  fileType: 'image/svg+xml',
  fileSize: 2400 + id * 137,
  uploadedAt: daysAgo(created, 11),
  uploadedById
});

export function buildSeed(): DemoDb {
  const users: DemoUser[] = [
    user(1, 'Grace', 'Mukamana', 'admin@demo.gov', 'ADMIN', '+250788100001', 'KN 4 Ave, Nyarugenge, Kigali', 120),
    user(2, 'Jean-Paul', 'Nsengimana', 'officer@demo.gov', 'POLICE_OFFICER', '+250788200002', 'KG 11 Ave, Kacyiru, Kigali', 110),
    user(3, 'Aline', 'Uwase', 'aline.uwase@demo.gov', 'POLICE_OFFICER', '+250788200003', 'Musanze Town, Northern Province', 100),
    user(4, 'Eric', 'Habimana', 'eric.habimana@demo.gov', 'POLICE_OFFICER', '+250788200004', 'KG 7 Ave, Kimihurura, Kigali', 95),
    user(5, 'Diane', 'Ingabire', 'diane.ingabire@demo.gov', 'POLICE_OFFICER', '+250788200005', 'Rwamagana, Eastern Province', 80),
    user(6, 'Amani', 'Rukundo', 'citizen@demo.gov', 'CITIZEN', '+250788300006', 'KG 541 St, Kimironko, Kigali', 75),
    user(7, 'Sarah', 'Mutoni', 'sarah.mutoni@example.com', 'CITIZEN', '+250788300007', 'KN 2 Rd, Nyamirambo, Kigali', 70),
    user(8, 'David', 'Niyonzima', 'david.niyonzima@example.com', 'CITIZEN', '+250788300008', 'KK 15 Rd, Kicukiro, Kigali', 64),
    user(9, 'Claudine', 'Umutoni', 'claudine.umutoni@example.com', 'CITIZEN', '+250788300009', 'KG 9 Ave, Remera, Kigali', 58),
    user(10, 'Patrick', 'Mugisha', 'patrick.mugisha@example.com', 'CITIZEN', '+250788300010', 'Gisozi, Gasabo, Kigali', 45),
    user(11, 'Josiane', 'Ishimwe', 'josiane.ishimwe@example.com', 'CITIZEN', '+250788300011', 'Kabeza, Kicukiro, Kigali', 30),
    user(12, 'Kevin', 'Rwema', 'kevin.rwema@example.com', 'CITIZEN', '+250788300012', 'Nyarutarama, Gasabo, Kigali', 12)
  ];

  const departments: DemoDepartment[] = [
    { id: 1, name: 'Central Police Station', description: 'Headquarters for Kigali City operations and general crime response.', location: 'KN 3 Rd, Nyarugenge, Kigali', contactInfo: '+250 788 311 155 · central@police.demo', createdAt: daysAgo(400), updatedAt: daysAgo(40) },
    { id: 2, name: 'Northern District Station', description: 'Covers Gasabo north, Gisozi and Jabana sectors.', location: 'KG 33 Ave, Gisozi, Kigali', contactInfo: '+250 788 311 201 · north@police.demo', createdAt: daysAgo(380), updatedAt: daysAgo(33) },
    { id: 3, name: 'Eastern Division', description: 'Kicukiro and the eastern corridor including Kabeza and Kanombe.', location: 'KK 31 Ave, Kicukiro, Kigali', contactInfo: '+250 788 311 330 · east@police.demo', createdAt: daysAgo(300), updatedAt: daysAgo(21) },
    { id: 4, name: 'Cybercrime & Fraud Unit', description: 'Specialised unit for online fraud, mobile money scams and digital evidence.', location: 'KG 7 Ave, Kimihurura, Kigali', contactInfo: '+250 788 311 404 · cyber@police.demo', createdAt: daysAgo(200), updatedAt: daysAgo(10) }
  ];

  const officers: DemoOfficer[] = [
    { id: 1, userId: 2, badgeNumber: 'RNP-2041', departmentId: 1, rank: 'Inspector', specialization: 'Violent crime', contactInfo: '+250788200002', jurisdiction: 'Nyarugenge District', createdAt: daysAgo(110), updatedAt: daysAgo(5) },
    { id: 2, userId: 3, badgeNumber: 'RNP-3115', departmentId: 2, rank: 'Sergeant', specialization: 'Burglary & theft', contactInfo: '+250788200003', jurisdiction: 'Gasabo North', createdAt: daysAgo(100), updatedAt: daysAgo(8) },
    { id: 3, userId: 4, badgeNumber: 'RNP-4420', departmentId: 4, rank: 'Detective', specialization: 'Cybercrime & fraud', contactInfo: '+250788200004', jurisdiction: 'National', createdAt: daysAgo(95), updatedAt: daysAgo(3) },
    { id: 4, userId: 5, badgeNumber: 'RNP-5178', departmentId: 3, rank: 'Constable', specialization: 'Community policing', contactInfo: '+250788200005', jurisdiction: 'Kicukiro District', createdAt: daysAgo(80), updatedAt: daysAgo(14) }
  ];

  const c = (
    id: number, userId: number, crimeType: string, status: string, priority: DemoComplaint['priority'],
    location: string, description: string, created: number, updated: number,
    assignedOfficerId: number | null = null, comments: DemoComment[] = [], evidences: DemoEvidence[] = []
  ): DemoComplaint => ({
    id, userId, crimeType, status, priority, priorityScore: PRIORITY_SCORE[priority],
    location, description, assignedOfficerId,
    createdAt: daysAgo(created, 8 + (id % 9), (id * 7) % 60),
    updatedAt: daysAgo(updated, 9 + (id % 8), (id * 11) % 60),
    comments, evidences
  });

  const complaints: DemoComplaint[] = [
    c(1001, 6, 'THEFT', 'RESOLVED', 'MEDIUM', 'Kimironko Market, Gasabo',
      'My phone (Samsung A54, black) was taken from my bag while I was buying vegetables at the market around 10:30. Two young men bumped into me near the eastern entrance and left quickly. A vendor saw one of them and can describe him.',
      62, 41, 2,
      [comment(1, 2, 'Officer Jean-Paul Nsengimana', 'Complaint received and assigned. We have requested CCTV footage from the market management.', 60),
       comment(2, 3, 'Officer Aline Uwase', 'Suspect identified from the footage and the device was recovered from a shop in Remera. Please come to Northern District Station with your ID to collect it.', 43),
       comment(3, 6, 'Amani Rukundo', 'Thank you so much. I collected the phone today.', 41, 15)],
      [evidence(1, 'market-entrance-cctv-still.svg', 'evidence-1.svg', 6, 61)]),
    c(1002, 6, 'BURGLARY', 'INVESTIGATING', 'HIGH', 'KG 541 St, Kimironko, Gasabo',
      'Our house was broken into between 20:00 and 23:00 while we were at a family event. The back kitchen door lock was forced. Missing: a laptop (HP Pavilion), a television, RWF 150,000 in cash and some jewellery. Neighbours heard a motorcycle leaving around 22:15.',
      18, 3, 2,
      [comment(4, 3, 'Officer Aline Uwase', 'Scene visit completed. Forensic team lifted prints from the kitchen door frame. Please send the laptop serial number if you still have the box.', 16),
       comment(5, 6, 'Amani Rukundo', 'Serial number is 5CD2345XYZ. The box also has the receipt from Ikaze Electronics.', 15, 18),
       comment(6, 3, 'Officer Aline Uwase', 'Noted. We have circulated the serial to pawn shops and repair centres in Gasabo and Nyarugenge.', 3)],
      [evidence(2, 'kitchen-door-damage.svg', 'evidence-2.svg', 6, 18), evidence(3, 'missing-items-list.svg', 'evidence-3.svg', 6, 17)]),
    c(1003, 6, 'HARASSMENT', 'UNDER_REVIEW', 'MEDIUM', 'Remera taxi park, Gasabo',
      'A man has repeatedly followed me from the taxi park to my workplace over the last two weeks, making unwanted comments and once trying to grab my arm. He appears every morning between 07:00 and 07:30 near the Sonatube stage. I have photos of him from a distance.',
      5, 4),
    c(1004, 6, 'FRAUD', 'SUBMITTED', 'HIGH', 'Online / Mobile Money',
      'I received a call from someone claiming to be from my mobile money provider asking me to confirm a transaction. They convinced me to share a code and RWF 420,000 was withdrawn from my account in three transfers to number 078 8XX XXXX. I have the SMS confirmations.',
      1, 1),
    c(1005, 6, 'VANDALISM', 'CLOSED', 'LOW', 'KG 541 St parking, Kimironko',
      'My car (RAD 123 B) was scratched along the entire driver side and the side mirror was broken overnight in our shared parking. Nothing was stolen. This is the second time this month and I suspect a neighbour we had a dispute with.',
      80, 66, 1,
      [comment(7, 2, 'Officer Jean-Paul Nsengimana', 'We spoke to the neighbour and the building security. No witnesses or camera coverage. Case closed with a mediation note; please report immediately if it happens again.', 66)]),
    c(1006, 6, 'OTHER', 'REJECTED', 'LOW', 'Nyarutarama Road, Gasabo',
      'Loud music from a bar near my home every weekend until 03:00. We have asked the owner several times with no result.',
      95, 92, null,
      [comment(8, 1, 'Grace Mukamana', 'This is a noise complaint which falls under the district administration (Gasabo District, Business licensing). We have forwarded your report to them; the police cannot act on it directly.', 92)]),

    c(1007, 7, 'ASSAULT', 'INVESTIGATING', 'CRITICAL', 'Nyamirambo, Biryogo junction',
      'I was attacked by two men outside the pharmacy at around 21:40 after refusing to hand over my bag. I was punched and fell, sustaining a cut above my eye (treated at Kibagabaga Hospital). The bag with my ID and RWF 35,000 was taken.',
      9, 2, 1,
      [comment(9, 2, 'Officer Jean-Paul Nsengimana', 'Medical report received. We have two persons of interest from the area; an identification parade is scheduled for next week.', 2)],
      [evidence(4, 'hospital-report.svg', 'evidence-3.svg', 7, 8)]),
    c(1008, 8, 'DRUG_RELATED', 'ASSIGNED', 'HIGH', 'Kicukiro Centre, behind the bus stop',
      'A group of young men sells and uses drugs every evening behind the bus stop. Students from the nearby school pass through that path. Activity peaks between 18:00 and 21:00.',
      7, 6, 4,
      [comment(10, 1, 'Grace Mukamana', 'Assigned to Eastern Division for a community patrol assessment.', 6)]),
    c(1009, 9, 'CYBER_CRIME', 'PENDING_EVIDENCE', 'MEDIUM', 'Online',
      'Someone created a fake Instagram account using my name and photos and is asking my contacts for money. At least three friends have already sent a total of RWF 90,000. The account is @claudine_u.official.',
      12, 4, 3,
      [comment(11, 4, 'Officer Eric Habimana', 'Please upload screenshots of the fake profile and the payment requests your friends received, including the mobile money numbers used.', 4)]),
    c(1010, 10, 'THEFT', 'SUBMITTED', 'MEDIUM', 'Gisozi, KG 33 Ave',
      'My motorcycle (RC 456 D, red TVS) was stolen from outside my shop while I was serving a customer. It happened in less than five minutes around 14:00. The ignition was locked.',
      2, 2),
    c(1011, 11, 'DOMESTIC_VIOLENCE', 'INVESTIGATING', 'CRITICAL', 'Kabeza, Kicukiro',
      'My neighbour is regularly beaten by her husband; last night we heard screaming and she came to our house with visible injuries. She is afraid to report herself. There are two children in the house.',
      4, 1, 4,
      [comment(12, 5, 'Officer Diane Ingabire', 'Thank you for reporting. A gender-based violence officer visited the family today and the victim has been referred to the Isange One Stop Centre. Protective measures are in place.', 1)]),
    c(1012, 12, 'ROBBERY', 'ASSIGNED', 'HIGH', 'Kacyiru, near the roundabout',
      'Armed robbery at my minimarket at 22:10. Two men with a knife took the day\'s cash (approximately RWF 310,000) and cigarettes. One wore a grey hoodie, the other a red cap. They fled on foot towards the stadium.',
      3, 2, 1,
      [], [evidence(5, 'shop-cctv-frame.svg', 'evidence-1.svg', 12, 3)]),
    c(1013, 7, 'FRAUD', 'RESOLVED', 'MEDIUM', 'Online / Bank transfer',
      'A seller on a Facebook marketplace group took a RWF 180,000 deposit for a fridge and disappeared. Phone switched off. I have the chat history and the transfer receipt.',
      40, 22, 3,
      [comment(13, 4, 'Officer Eric Habimana', 'The number was linked to two other reports. The suspect was arrested in Huye and the deposits are being returned through the court process.', 22)]),
    c(1014, 8, 'VANDALISM', 'UNDER_REVIEW', 'LOW', 'Kicukiro, KK 15 Rd',
      'Graffiti and broken street lights along the road near the primary school. It happened over the weekend. The area is now very dark at night.',
      6, 5),
    c(1015, 9, 'BURGLARY', 'CLOSED', 'MEDIUM', 'Remera, KG 9 Ave',
      'Office break-in over the weekend. Two desktop computers and a projector were stolen from the second floor. The security guard says he saw nothing.',
      55, 30, 2,
      [comment(14, 3, 'Officer Aline Uwase', 'Equipment recovered from a second-hand shop in Nyabugogo. The security guard has been charged as an accomplice.', 30)]),
    c(1016, 10, 'ASSAULT', 'REJECTED', 'LOW', 'Gisozi',
      'A customer insulted me and threatened to come back after I refused to give him credit.',
      50, 48, null,
      [comment(15, 1, 'Grace Mukamana', 'No physical assault occurred and no specific threat to life was described. Please re-file with details if the person returns or makes a direct threat.', 48)]),
    c(1017, 11, 'KIDNAPPING', 'RESOLVED', 'CRITICAL', 'Kabeza bus stop',
      'My 9-year-old son did not come home from school. He was last seen at the bus stop at 16:00 with an unknown adult.',
      28, 27, 1,
      [comment(16, 2, 'Officer Jean-Paul Nsengimana', 'The child was found safe at a relative\'s home in Masaka the same evening. The relative had picked him up without informing the parents. Report resolved.', 27, 21)]),
    c(1018, 12, 'HARASSMENT', 'INVESTIGATING', 'MEDIUM', 'Online / WhatsApp',
      'Repeated threatening messages from an unknown number after I posted about a local business. The messages include my home address.',
      10, 3, 3,
      [comment(17, 4, 'Officer Eric Habimana', 'The number has been traced to a registered SIM; the owner has been summoned for questioning.', 3)]),
    c(1019, 7, 'THEFT', 'ASSIGNED', 'LOW', 'Nyamirambo, Mumena',
      'Three solar panels were stolen from my roof during the night. The thieves used a ladder from the construction site next door.',
      14, 12, 2),
    c(1020, 8, 'ARSON', 'INVESTIGATING', 'HIGH', 'Kicukiro, Niboye',
      'A fire was deliberately set to a pile of goods at the back of my storage unit around 02:00. The night guard saw someone running away. Fire brigade contained it but goods worth about RWF 2,000,000 were destroyed.',
      21, 7, 4,
      [comment(18, 5, 'Officer Diane Ingabire', 'Fire investigation report confirms accelerant use. Investigating a dispute with a former business partner.', 7)],
      [evidence(6, 'storage-unit-after-fire.svg', 'evidence-2.svg', 8, 20)])
  ];

  const settings: DemoSystemSettings = {
    id: 1,
    emailNotificationsEnabled: true,
    smsNotificationsEnabled: true,
    maintenanceMode: false,
    systemVersion: '1.4.2',
    maxFileUploadSize: 10,
    allowedFileTypes: ['jpg', 'jpeg', 'png', 'pdf', 'mp4'],
    autoAssignComplaints: false,
    defaultPriorityLevel: 'MEDIUM',
    retentionPeriodDays: 365,
    updatedAt: daysAgo(10)
  };

  return {
    version: DEMO_DB_VERSION,
    seededAt: new Date().toISOString(),
    users, departments, officers, complaints, settings,
    nextId: { users: 100, departments: 10, officers: 10, complaints: 1021, comments: 100, evidences: 100 }
  };
}
