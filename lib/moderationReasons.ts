export type ModerationReasonKind = 'review' | 'block';

export interface ModerationReasonDefinition {
  code: string;
  kind: ModerationReasonKind;
  titleEs: string;
  summaryEs: string;
  titleEn: string;
  explanationEn: string;
}

export const MODERATION_REASONS: readonly ModerationReasonDefinition[] = [
  // ── Review reasons (temporary suspension pending verification; appealable) ──
  {
    code: 'copyright_claim_review',
    kind: 'review',
    titleEs: 'Presunto uso sin permiso de imágenes o derechos de autor',
    summaryEs:
      'Recibimos un reporte o detectamos material que podría pertenecer a un tercero sin autorización comercial verificada. Tu cuenta permanece en revisión mientras comprobamos la titularidad o licencia.',
    titleEn: 'Pending Verification of Image Ownership and Copyright Authorization',
    explanationEn:
      'Under our Content Policies (Section 06) and Terms and Conditions (Section 04), accounts may only extract, host, or index images, trademarks, and catalogs for which they hold ownership, a valid commercial license, or verifiable authorization. Following a report or automated compliance flag regarding potentially unauthorized third-party imagery, your account has been placed under temporary review while our team verifies rights ownership.',
  },
  {
    code: 'non_commercial_content_review',
    kind: 'review',
    titleEs: 'Contenido reiterado sin propósito comercial',
    summaryEs:
      'Se detectaron envíos repetidos de imágenes vacías, únicamente numéricas, retratos sin producto o escenas ajenas a un catálogo vendible.',
    titleEn: 'Repeated Non-Commercial or Off-Catalog Submissions',
    explanationEn:
      'BotVex API is strictly dedicated to indexing legitimate catalogs of sellable products, commercial services, and trade samples. Under our Content Policies (Section 02), repeated uploads or extractions consisting of blank frames, standalone numeric data, casual portraits without sellable products, or unrelated scenes outside commercial catalog use may trigger a manual account review.',
  },
  {
    code: 'restricted_domain_attempts',
    kind: 'review',
    titleEs: 'Intentos reiterados con dominios restringidos',
    summaryEs:
      'Tu cuenta registró múltiples intentos de enviar URLs pertenecientes a dominios bloqueados por nuestras políticas de contenido.',
    titleEn: 'Repeated Submissions Involving Restricted Domains',
    explanationEn:
      'Under our Content Policies (Section 04), BotVex API maintains an active blocklist covering explicit adult portals, webcam networks, and extreme shock-gore domains. Repeated attempts to submit restricted URLs, mirrors, or prohibited domains have placed your account under review to confirm compliance with our safety standards.',
  },
  {
    code: 'quota_evasion_review',
    kind: 'review',
    titleEs: 'Posible evasión de cuotas o múltiples cuentas',
    summaryEs:
      'Se identificó actividad compatible con el intento de reiniciar créditos gratuitos, rotar accesos o eludir los límites operativos del plan.',
    titleEn: 'Suspected Quota Circumvention or Multi-Account Abuse',
    explanationEn:
      'Our Terms and Conditions (Section 05) prohibit creating multiple automated accounts, rotating proxies, or deleting accounts and storage files in order to reset free-tier allowances or bypass platform limits. Your account has been placed under review while we inspect recent usage activity.',
  },
  {
    code: 'abnormal_api_traffic_review',
    kind: 'review',
    titleEs: 'Tráfico anómalo o automatización no permitida',
    summaryEs:
      'Detectamos patrones de solicitudes masivas, automatizaciones fuera de los endpoints documentados o actividad que afecta la estabilidad compartida.',
    titleEn: 'Abnormal API Traffic or Unauthorized Automation',
    explanationEn:
      'Under our Terms and Conditions (Section 03) and Acceptable Use rules (Privacy Policy Section 09), users must operate within documented endpoints and assigned plan limits without running abusive automation, scraping our platform, or disrupting shared infrastructure stability. Your account is temporarily under review while we examine this traffic pattern.',
  },
  {
    code: 'misleading_catalog_metadata',
    kind: 'review',
    titleEs: 'Metadatos engañosos o posible inyección de instrucciones',
    summaryEs:
      'Se detectaron textos o atributos de catálogo que podrían manipular respuestas de BotVex Asistente o inducir confusión a usuarios finales.',
    titleEn: 'Deceptive Catalog Metadata or Prompt-Injection Attempt',
    explanationEn:
      'Under our Content Policies (Section 07), catalog data exposed through BotVex API and BotVex AI must remain accurate and truthful. Embedding deceptive metadata, hidden prompt-injection instructions, or misleading product details is prohibited and has triggered a compliance review of your account.',
  },
  {
    code: 'account_verification_review',
    kind: 'review',
    titleEs: 'Verificación de elegibilidad o datos de organización',
    summaryEs:
      'Necesitamos confirmar que la cuenta cumple el requisito de mayoría de edad (18+) o que representa legítimamente a la organización indicada.',
    titleEn: 'Account Eligibility and Organization Verification',
    explanationEn:
      'Under our Terms and Conditions (Section 02) and Privacy and Usage Policies (Section 09), BotVex API accounts are strictly limited to individuals aged 18 or older—or authorized representatives of legitimate commercial entities—with accurate organization details. Your account is currently paused pending eligibility verification.',
  },

  // ── Permanent block reasons (zero tolerance; irreversible wipe; no appeals) ──
  {
    code: 'csam_csae',
    kind: 'block',
    titleEs: 'Explotación o abuso sexual de menores (CSAM/CSAE)',
    summaryEs:
      'La cuenta fue eliminada definitivamente por tolerancia cero frente a cualquier material real, ilustrado o sintético vinculado con explotación o abuso infantil.',
    titleEn: 'Child Sexual Abuse or Exploitation Material (CSAM/CSAE)',
    explanationEn:
      'Search Link Corp enforces absolute zero tolerance for child sexual abuse or exploitation material (CSAM/CSAE) in any photographic, illustrated, or synthetic form, as stated in our Content Policies (Section 02) and Terms and Conditions (Section 07). Following confirmed detection, your account and email address have been permanently banned.',
  },
  {
    code: 'explicit_pornography',
    kind: 'block',
    titleEs: 'Pornografía explícita o desnudez sexualizada',
    summaryEs:
      'La cuenta fue bloqueada definitivamente por procesar o almacenar contenido sexual explícito, actos sexuales, desnudez frontal sexualizada o promoción pornográfica.',
    titleEn: 'Explicit Pornography or Sexualized Nudity',
    explanationEn:
      'Under our Content Policies (Section 02) and Terms and Conditions (Section 07), explicit pornography, sexual acts, sexualized frontal or genital nudity, escort services, and the promotion of pornographic portals are strictly prohibited. Because this violation was confirmed under our zero-tolerance safety rules, your account has been permanently terminated.',
  },
  {
    code: 'extreme_violence_gore',
    kind: 'block',
    titleEs: 'Violencia letal, gore o armas ensanguentadas',
    summaryEs:
      'La cuenta fue bloqueada definitivamente por material de violencia gráfica extrema, cadáveres, mutilaciones, agresiones con armas o apología de autolesiones.',
    titleEn: 'Extreme Lethal Violence, Gore, or Bloodied Weapons',
    explanationEn:
      'Our Content Policies (Section 02) and Terms and Conditions (Section 07) strictly prohibit extreme lethal or graphic violence, including killings, executions, corpses, human remains, torture, mutilation, bloodied weapons, violent assaults, and encouragement of self-harm. This severe safety violation resulted in permanent account deletion.',
  },
  {
    code: 'face_falsification_deepfake',
    kind: 'block',
    titleEs: 'Falsificación de rostros o manipulación facial (deepfake)',
    summaryEs:
      'Se comprobó falsificación, alteración o intercambio facial con IA (deepfake o montaje) prohibido bajo tolerancia cero en nuestras políticas.',
    titleEn: 'Confirmed Face Falsification or Deepfake Manipulation',
    explanationEn:
      'Under our Content Policies (Sections 02 and 08) and Terms and Conditions (Section 10), falsifying, manipulating, or swapping a person’s face—including deepfakes, deceptive edits, or unauthorized AI face replacement—carries zero tolerance. Following confirmed evidence, your account has been permanently blocked with no option for appeal.',
  },
  {
    code: 'identity_impersonation',
    kind: 'block',
    titleEs: 'Suplantación de identidad o representación falsa',
    summaryEs:
      'Se comprobó la suplantación de identidad de una persona, marca u organización comercial para engañar a terceros.',
    titleEn: 'Confirmed Identity or Brand Impersonation',
    explanationEn:
      'Under our Content Policies (Sections 02 and 08), Terms and Conditions (Section 10), and Privacy and Usage Policies (Section 09), impersonating an individual, brand, or organization is strictly forbidden. Upon verification of this infringement, your account has been permanently removed.',
  },
  {
    code: 'confirmed_copyright_theft',
    kind: 'block',
    titleEs: 'Robo confirmado de catálogos o derechos de autor',
    summaryEs:
      'Tras verificar la denuncia o reincidencia grave, se confirmó el uso no autorizado de catálogos, marcas o imágenes protegidas de terceros.',
    titleEn: 'Confirmed Copyright Infringement or Unauthorized Catalog Theft',
    explanationEn:
      'Under our Content Policies (Sections 06 and 08) and Terms and Conditions (Sections 04 and 10), copying third-party catalogs or hosting copyrighted imagery without verifiable license or authorization is strictly prohibited. Following confirmed verification of severe infringement, your account and all associated data have been permanently deleted.',
  },
  {
    code: 'terrorism_hate_illicit_fraud',
    kind: 'block',
    titleEs: 'Terrorismo, odio grave, fraude o bienes ilícitos',
    summaryEs:
      'La cuenta fue bloqueada definitivamente por material vinculado con extremismo violento, incitación grave al odio, estafas financieras o comercio ilícito.',
    titleEn: 'Terrorism, Severe Hate Speech, Fraud, or Unlawful Goods',
    explanationEn:
      'Our Content Policies (Section 02) and Terms and Conditions (Section 07) strictly prohibit terrorism, violent extremism, severe hate speech, financial fraud, scams, and unlawful goods or services. This severe breach resulted in immediate permanent termination of your account.',
  },
  {
    code: 'malware_security_evasion',
    kind: 'block',
    titleEs: 'Malware, ataques técnicos o evasión grave de moderación',
    summaryEs:
      'La cuenta fue bloqueada definitivamente por distribuir software malicioso, atacar la infraestructura, realizar ingeniería inversa o intentar eludir la moderación.',
    titleEn: 'Malware, Infrastructure Abuse, or Severe Moderation Evasion',
    explanationEn:
      'Under our Terms and Conditions (Sections 03 and 10), Content Policies (Sections 07 and 08), and Privacy and Usage Policies (Section 09), distributing malicious software or links, attacking platform infrastructure, attempting unauthorized access or reverse engineering, or deliberately evading safety moderation results in immediate permanent account deletion.',
  },
];

const REASON_BY_CODE = new Map<string, ModerationReasonDefinition>(
  MODERATION_REASONS.map((r) => [r.code, r]),
);

export function getModerationReasonsByKind(
  kind: ModerationReasonKind,
): ModerationReasonDefinition[] {
  return MODERATION_REASONS.filter((r) => r.kind === kind);
}

export function getModerationReasonByCode(
  code: string | null | undefined,
): ModerationReasonDefinition | null {
  if (!code || typeof code !== 'string') return null;
  return REASON_BY_CODE.get(code.trim()) ?? null;
}
