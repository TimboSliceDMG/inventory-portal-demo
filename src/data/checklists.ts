import type { OperationalChecklist, PortalDocument } from '../types/inventory';

export const OPERATIONAL_CHECKLISTS: OperationalChecklist[] = [
  {
    id: 'thoracic-simulator-checklist',
    title: 'Thoracic Simulator Pre-Ship & Return Checklist',
    subtitle: 'Inspection checklist for Silicone Chest Model Pelican Cases (NMD-CM-01 to NMD-CM-05)',
    category: 'Chest Models',
    sections: [
      {
        title: 'Simulator Pelican Case',
        items: [
          { id: 'ts-1', requiredQty: '1', label: 'Silicone Thoracic Chest Model' },
          { id: 'ts-2', requiredQty: '2', label: 'Silicone Chest Wall Skin + Backup Insert' },
          { id: 'ts-3', requiredQty: '1', label: 'Aortic & Mitral Valve Cartridge Bases' },
          { id: 'ts-4', requiredQty: '1', label: 'Soft Tissue Retractor & Scope Mount' },
          { id: 'ts-5', requiredQty: '1', label: 'Tabletop Tripod / Clamp Stand' },
        ],
      },
      {
        title: 'Instruments & Consumables',
        items: [
          { id: 'ts-6', requiredQty: '1', label: 'Minimally Invasive Instrument Tray' },
          { id: 'ts-7', requiredQty: '2', label: 'Tourniquet Sets' },
          { id: 'ts-8', requiredQty: '12 pc', label: '2-0 Braided Polyester Double-Arm Sutures' },
        ],
      },
    ],
  },
  {
    id: 'novavalve-wetlab-restock',
    title: 'NovaValve Wet Lab Restock Checklist',
    subtitle: 'Non-disposable verification and disposable replenishment for NMD-WL-01 & NMD-WL-02',
    category: 'Wet Lab Kits',
    sections: [
      {
        title: 'Non-Disposable Hardware',
        items: [
          { id: 'nw-1', requiredQty: '3', label: 'NovaValve Demo Implant Samples (Sizes 21, 23, 25)' },
          { id: 'nw-2', requiredQty: '1', label: 'Sizer Tray with Handles & Sizing Gauge' },
          { id: 'nw-3', requiredQty: '1', label: 'Surgical Instrument Set (Drivers, Scissors, Forceps)' },
        ],
      },
      {
        title: 'Disposables & PPE',
        items: [
          { id: 'nw-4', requiredQty: '4', label: 'Disposable Wet Lab Station Trays' },
          { id: 'nw-5', requiredQty: '24', label: 'PTFE Felt Pledgets' },
          { id: 'nw-6', requiredQty: '1 box', label: 'Nitrile Exam Gloves (Medium & Large)' },
          { id: 'nw-7', requiredQty: '1', label: 'Surface Sanitizing Wipes & Paper Towels' },
        ],
      },
    ],
  },
  {
    id: 'novamed-rep-onboarding-picklist',
    title: 'NovaMed Field Rep Onboarding Pick List',
    subtitle: 'Standard demo kit assembly for onboarding new clinical education specialists',
    category: 'Fulfillment',
    sections: [
      {
        title: 'Demo Models & Sizers',
        items: [
          { id: 'ob-1', requiredQty: '1', label: 'Tabletop Valve Sizer Demo Stand' },
          { id: 'ob-2', requiredQty: '1 set', label: 'NovaValve Sizer Set (19-27mm)' },
          { id: 'ob-3', requiredQty: '2', label: 'NovaValve Demo Implant Samples (Sizes 23 & 25)' },
          { id: 'ob-4', requiredQty: '1', label: 'Silicone Root Holder & Model' },
        ],
      },
    ],
  },
];

export const PORTAL_DOCUMENTS: PortalDocument[] = [
  {
    id: 'doc-lab-request-sop',
    title: 'NovaMed Clinical Lab Request SOP (Demo Template)',
    category: 'SOP',
    description:
      'Standard operating workflow for requesting dry lab simulators, wet lab kits, and return FedEx labels.',
    url: '#demo-document',
    fileName: 'NovaMed-Lab-Request-SOP.pdf',
    updatedAt: '2026-12-22',
  },
  {
    id: 'doc-simulator-care',
    title: 'Thoracic Simulator Care & Setup Guide',
    category: 'Manual',
    description: 'Assembly, cleaning, and replacement skin guidance for NMD-CM-01 through NMD-CM-05.',
    url: '#demo-document',
    fileName: 'Thoracic-Simulator-Setup-Guide.pdf',
    updatedAt: '2026-12-18',
  },
  {
    id: 'doc-coresync-sla',
    title: 'CoreSync Logistics Fulfillment SLA',
    category: 'SOP',
    description: 'Receiving, climate-controlled storage, custom kitting, and same-day 1:00 PM outbound cutoff.',
    url: '#demo-document',
    fileName: 'CoreSync-Fulfillment-SLA.pdf',
    updatedAt: '2026-12-20',
  },
];
