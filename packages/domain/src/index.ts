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
export {
  IT_KEYWORD_STEMS,
  IT_SHORT_WORDS,
  isPossiblyOutOfSector,
  mentionsItKeyword,
} from "./sector-keywords.ts";
export { IT_FAMILIES_81, IT_SEGMENTS, isItSector, parseUnspscCode } from "./unspsc.ts";
export type { UnspscCode } from "./unspsc.ts";
export { OCR_THRESHOLDS, detectSections, needsOcr, sectionAt } from "./pliego-text.ts";
export type { PliegoPage, PliegoSection } from "./pliego-text.ts";
export {
  DATE_KINDS,
  EXTRACTION_SCHEMA_VERSION,
  INDICATORS,
  LEGAL_FACTOR_LIMITS,
  MAX_QUOTE_LENGTH,
  MIN_QUOTE_LENGTH,
  REDACTED,
  REQUIREMENT_TYPES,
  SCORING_FACTOR_TYPES,
  citationSchema,
  legalFactorWarnings,
  pliegoExtractionSchema,
  redactContactData,
  redactExtractionFreeText,
  requirementSchema,
} from "./extraction.ts";
export type { Citation, PliegoExtraction, Requirement, ScheduleEntry, ScoringFactor } from "./extraction.ts";
export {
  PreparedDocuments,
  QUOTE_PART_LIMITS,
  findNumber,
  normalizeForCitation,
  prepareDocuments,
  quoteMentionsNumber,
  quoteParts,
  verifyCitation,
} from "./citations.ts";
export type {
  CitationCheck,
  DocumentPages,
  NumberMatch,
  NumberMatchOptions,
  VerifyOptions,
} from "./citations.ts";
export { MIPYME_WORDS, groundingIssues } from "./grounding.ts";
export type { GroundingIssue } from "./grounding.ts";
export { MAX_CONTRACT_COMBINATIONS, SMMLV_BY_YEAR, computeCompatibility } from "./compatibility.ts";
export type {
  CompatibilityInput,
  CompatibilityResult,
  ElementStatus,
  LegalFactorScore,
  ProcessContext,
  RequirementVerdict,
  Verdict,
} from "./compatibility.ts";
export {
  documentKind,
  isAnalyzableModality,
  isSpecialRegimeModality,
  normalizeSecopDocument,
  normalizeSecopProcess,
  parseSecopDate,
} from "./secop-process.ts";
export type { DocumentKind, NormalizedDocument, NormalizedProcess, SodaRecord } from "./secop-process.ts";
