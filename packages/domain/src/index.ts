export { SAMPLE_COMPANY_ID } from "./demo.ts";
export {
  COMPANY_SIZES,
  PROFILE_LIMITS,
  companyProfileSchema,
  isMipyme,
  validateCompanyProfile,
} from "./company-profile.ts";
export type {
  CompanyProfile,
  CompanySize,
  ExperienceEntry,
  ProfileFieldError,
  ProfileValidation,
} from "./company-profile.ts";
export { IT_SEGMENTS, isItSector, parseUnspscCode } from "./unspsc.ts";
export type { UnspscCode } from "./unspsc.ts";
export { OCR_THRESHOLDS, detectSections, needsOcr, sectionAt } from "./pliego-text.ts";
export type { PliegoPage, PliegoSection } from "./pliego-text.ts";
