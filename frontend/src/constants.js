export const SERVICE_TYPES = {
  OBJECT_STORAGE: "Object Storage",
  CO_LOCATION: "Co Location",
  D_IPVPN: "D-IPVPN",
  FIREWALL: "Firewall",
  VIRTUAL_HOSTING: "Virtual Hosting",
  ZOHO_EMAIL: "Zoho Email",
  WAF: "WAF (Web App Firewall)",
  D_EDL: "D-EDL",
  D_DAB: "D-DAB",
  D_BIL: "D-BIL",
  CS_CGP_EMAIL: "CS-CGP Email",
  DATA_BACKUP: "Data Backup",
};

export const SERVICE_META = {
  OBJECT_STORAGE: { category: "Cloud & Storage", color: "cyan", short: "Storage" },
  CO_LOCATION: { category: "Hosting & Space", color: "blue", short: "Co-Lo" },
  D_IPVPN: { category: "Connectivity", color: "blue", short: "VPN" },
  FIREWALL: { category: "Cybersecurity", color: "orange", short: "Security" },
  VIRTUAL_HOSTING: { category: "Cloud & Storage", color: "cyan", short: "Hosting" },
  ZOHO_EMAIL: { category: "Enterprise Email", color: "green", short: "Mail" },
  WAF: { category: "Cybersecurity", color: "orange", short: "Security" },
  D_EDL: { category: "Connectivity", color: "blue", short: "Network" },
  D_DAB: { category: "Connectivity", color: "blue", short: "Network" },
  D_BIL: { category: "Connectivity", color: "blue", short: "Billing" },
  CS_CGP_EMAIL: { category: "Enterprise Email", color: "green", short: "Mail" },
  DATA_BACKUP: { category: "Cloud & Storage", color: "cyan", short: "Backup" },
};

export const LOCATIONS = {
  HEADQUARTERS: "Headquarters",
  WELIKADA: "Welikada",
  PITIPANA: "Pitipana",
};

export const LOCATION_META = {
  HEADQUARTERS: {
    name: "Headquarters",
    city: "Colombo 01",
    tag: "Corporate HQ",
    color: "blue",
    description: "Main Corporate Telecom & Network Operations Center",
  },
  WELIKADA: {
    name: "Welikada Data Center",
    city: "Colombo",
    tag: "Primary IDC",
    color: "cyan",
    description: "Enterprise Internet Data Center & Colocation Facility",
  },
  PITIPANA: {
    name: "Pitipana Tier III DC",
    city: "Homagama",
    tag: "Tier III Certified",
    color: "green",
    description: "National Tier III Data Center with 99.982% SLA uptime",
  },
};

export const CONTACT_TYPES = {
  TECHNICAL: "Technical",
  ADMINISTRATIVE: "Administrative",
};
