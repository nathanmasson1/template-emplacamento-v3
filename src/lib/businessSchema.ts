export const DEFAULT_BUSINESS_SCHEMA_TYPE = 'HomeAndConstructionBusiness';

export const BUSINESS_SCHEMA_TYPE_OPTIONS = [
  { value: 'HomeAndConstructionBusiness', label: 'HomeAndConstructionBusiness - obras, reformas e construcao' },
  { value: 'LocalBusiness', label: 'LocalBusiness - negocio local generico' },
  { value: 'ProfessionalService', label: 'ProfessionalService - servico profissional' },
  { value: 'Store', label: 'Store - loja ou varejo' },
  { value: 'Restaurant', label: 'Restaurant - restaurante' },
  { value: 'Dentist', label: 'Dentist - clinica odontologica' },
  { value: 'MedicalBusiness', label: 'MedicalBusiness - saude e clinicas' },
  { value: 'BeautySalon', label: 'BeautySalon - salao de beleza' },
  { value: 'AutoRepair', label: 'AutoRepair - oficina mecanica' },
  { value: 'RealEstateAgent', label: 'RealEstateAgent - imobiliaria/corretor' },
  { value: 'LegalService', label: 'LegalService - advocacia' },
  { value: 'HVACBusiness', label: 'HVACBusiness - ar condicionado/climatizacao' },
  { value: 'Electrician', label: 'Electrician - eletricista' },
  { value: 'Plumber', label: 'Plumber - encanador' },
  { value: 'RoofingContractor', label: 'RoofingContractor - telhados/coberturas' },
  { value: 'Locksmith', label: 'Locksmith - chaveiro' },
  { value: '__custom', label: 'Personalizado' },
] as const;

export function normalizeBusinessSchemaType(value: unknown, fallback = DEFAULT_BUSINESS_SCHEMA_TYPE) {
  if (typeof value !== 'string') return fallback;

  const trimmed = value.trim();
  if (!trimmed) return fallback;

  const schemaType = trimmed
    .replace(/^https?:\/\/schema\.org\//i, '')
    .replace(/^schema:/i, '')
    .trim();

  return /^[A-Za-z][A-Za-z0-9]*$/.test(schemaType) ? schemaType : fallback;
}

export function getBusinessSchemaType(config: any) {
  const seoConfig = config?.seo || {};
  const selectedType = seoConfig.businessSchemaType || DEFAULT_BUSINESS_SCHEMA_TYPE;

  if (selectedType === '__custom') {
    return normalizeBusinessSchemaType(seoConfig.businessSchemaCustomType);
  }

  return normalizeBusinessSchemaType(selectedType);
}
