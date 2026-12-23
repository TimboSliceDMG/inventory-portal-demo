import type { ClinicalLabEvent } from '../types/inventory';

export const EMAIL_LAB_EVENTS: ClinicalLabEvent[] = [
  {
    id: 'evt-national-cardiac-summit-2027-01-14',
    account: 'National Cardiac Innovation Summit',
    salesRep: 'Hannah Morales',
    surgeonTargets: 'Symposium Faculty & Hands-On Booth',
    location: 'Convention Hall C, Boston MA',
    date: '2027-01-14',
    time: 'Jan 14 - 16 (Advance ship by Jan 9)',
    status: 'scheduled',
    clinicalSupport: 'NovaMed Trade Show Operations',
    notes: 'Requires modular LED display case plus 2 thoracic simulators and leak test rig.',
    equipment: [
      { id: 'ev-ncs-1', category: 'Event Display', label: 'Modular Trade Show LED Display Case (NMD-EV-01)', qty: '1' },
      { id: 'ev-ncs-2', category: 'Chest Models', label: 'Thoracic Simulator Cases #2 & #4', qty: '2' },
      { id: 'ev-ncs-3', category: 'Leak Test', label: 'Hydrostatic Valve Leak Test Rig #1 (NMD-LT-01)', qty: '1' },
    ],
  },
];
