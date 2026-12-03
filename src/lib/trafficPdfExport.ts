import { jsPDF } from 'jspdf';
import type { OrganizationServiceItem } from '../components/DesktopOrganizationView';
import {
  CLIENT_ANTI_BURST_BY_TIER,
  CLIENT_PLAN_LIMITS_BY_TIER,
  fetchServiceTrafficLimits,
  fetchServiceTrafficMetrics,
  fetchServiceTrafficSuspend,
  type PlanTier,
} from './accountActionsClient';
import type { SupportedLocale } from './i18n';

interface TrafficPdfLabels {
  docTitle: string;
  subtitleOrg: string;
  generatedAt: string;
  cardsSectionTitle: string;
  totalLabel: string;
  minuteLabel: string;
  hourLabel: string;
  dayLabel: string;
  monthlyServiceLabel: string;
  planFree: string;
  planPlus: string;
  planPlusMax: string;
  planPro: string;
  planProMax: string;
  metricsSectionTitle: string;
  metricTotal: string;
  metricMinute: string;
  metricHour: string;
  metricDay: string;
  metricServiceMonth: string;
  metricAccountMonth: string;
  metricRemainingPlan: string;
  limitsSectionTitle: string;
  limitMinute: string;
  limitHour: string;
  limitDay: string;
  limitAntiBurst: string;
  limitQuickSecurity: string;
  enabledText: string;
  disabledText: string;
  armedText: string;
  standbyText: string;
  perSecSuffix: string;
  suspendSectionTitle: string;
  suspendStateLabel: string;
  suspendStatePaused: string;
  suspendStateOperational: string;
  suspendTimerLabel: string;
  suspendTimerNone: string;
  suspendTimerIndefinite: string;
  suspendMessageLabel: string;
  serviceSectionTitle: string;
  serviceNameLabel: string;
  serviceSlugLabel: string;
  serviceStatusLabel: string;
  serviceStatusActive: string;
  serviceStatusInactive: string;
  serviceKeyLabel: string;
  serviceEndpointLabel: string;
  serviceItemsLabel: string;
  serviceCreatedLabel: string;
  pageLabel: string;
}

const PDF_LABELS: Record<SupportedLocale, TrafficPdfLabels> = {
  es: {
    docTitle: 'Search Link · Reporte de tráfico',
    subtitleOrg: 'Organización',
    generatedAt: 'Generado',
    cardsSectionTitle: 'Vista visual de recuadros',
    totalLabel: 'En total',
    minuteLabel: 'Peticiones por minuto',
    hourLabel: 'Por hora',
    dayLabel: 'En el día',
    monthlyServiceLabel: 'Uso mensual del servicio',
    planFree: 'Plan gratuito',
    planPlus: 'Plan Plus',
    planPlusMax: 'Plan Plus+',
    planPro: 'Plan Pro',
    planProMax: 'Plan Pro+',
    metricsSectionTitle: 'Métricas de consumo en tiempo real',
    metricTotal: 'Peticiones totales del servicio',
    metricMinute: 'Peticiones en el minuto actual (UTC)',
    metricHour: 'Peticiones en la hora actual (UTC)',
    metricDay: 'Peticiones en el día actual (UTC)',
    metricServiceMonth: 'Peticiones del servicio en el mes (UTC)',
    metricAccountMonth: 'Consumo mensual compartido de la cuenta',
    metricRemainingPlan: 'Peticiones restantes del plan activo',
    limitsSectionTitle: 'Reglas de límite y protección',
    limitMinute: 'Tope por minuto',
    limitHour: 'Tope por hora',
    limitDay: 'Tope diario',
    limitAntiBurst: 'Bloqueo anti-ráfagas',
    limitQuickSecurity: 'Seguridad rápida (POST HMAC-SHA256)',
    enabledText: 'Activado',
    disabledText: 'Desactivado',
    armedText: 'Armada (activa)',
    standbyText: 'En espera',
    perSecSuffix: 'pet/s',
    suspendSectionTitle: 'Estado de disponibilidad (Suspender)',
    suspendStateLabel: 'Estado del tráfico',
    suspendStatePaused: 'Pausado (HTTP 503)',
    suspendStateOperational: 'Operativo (normal)',
    suspendTimerLabel: 'Temporizador de reactivación',
    suspendTimerNone: 'Sin pausa activa',
    suspendTimerIndefinite: 'Manual hasta pulsar Despausar',
    suspendMessageLabel: 'Mensaje 503',
    serviceSectionTitle: 'Detalles técnicos del servicio',
    serviceNameLabel: 'Servicio',
    serviceSlugLabel: 'Identificador (slug)',
    serviceStatusLabel: 'Estado del servicio',
    serviceStatusActive: 'Activo',
    serviceStatusInactive: 'Desactivado',
    serviceKeyLabel: 'API Key (prefijo)',
    serviceEndpointLabel: 'Endpoint',
    serviceItemsLabel: 'Elementos publicados',
    serviceCreatedLabel: 'Creado el',
    pageLabel: 'Página',
  },
  en: {
    docTitle: 'Search Link · Traffic report',
    subtitleOrg: 'Organization',
    generatedAt: 'Generated',
    cardsSectionTitle: 'Visual cards snapshot',
    totalLabel: 'Total',
    minuteLabel: 'Requests per minute',
    hourLabel: 'Per hour',
    dayLabel: 'Today',
    monthlyServiceLabel: 'Service monthly usage',
    planFree: 'Free plan',
    planPlus: 'Plus plan',
    planPlusMax: 'Plus+ plan',
    planPro: 'Pro plan',
    planProMax: 'Pro+ plan',
    metricsSectionTitle: 'Real-time consumption metrics',
    metricTotal: 'Cumulative service requests',
    metricMinute: 'Requests in current minute (UTC)',
    metricHour: 'Requests in current hour (UTC)',
    metricDay: 'Requests in current day (UTC)',
    metricServiceMonth: 'Service requests this month (UTC)',
    metricAccountMonth: 'Shared account monthly usage',
    metricRemainingPlan: 'Remaining requests in active plan',
    limitsSectionTitle: 'Rate limits and protection rules',
    limitMinute: 'Per-minute cap',
    limitHour: 'Per-hour cap',
    limitDay: 'Daily cap',
    limitAntiBurst: 'Anti-burst protection',
    limitQuickSecurity: 'Quick security (POST HMAC-SHA256)',
    enabledText: 'Enabled',
    disabledText: 'Disabled',
    armedText: 'Armed (active)',
    standbyText: 'Standby',
    perSecSuffix: 'req/s',
    suspendSectionTitle: 'Availability status (Suspend)',
    suspendStateLabel: 'Traffic state',
    suspendStatePaused: 'Paused (HTTP 503)',
    suspendStateOperational: 'Operational (normal)',
    suspendTimerLabel: 'Auto-reactivation timer',
    suspendTimerNone: 'No active pause',
    suspendTimerIndefinite: 'Manual until Resume',
    suspendMessageLabel: '503 message',
    serviceSectionTitle: 'Service technical details',
    serviceNameLabel: 'Service',
    serviceSlugLabel: 'Slug',
    serviceStatusLabel: 'Service status',
    serviceStatusActive: 'Active',
    serviceStatusInactive: 'Inactive',
    serviceKeyLabel: 'API Key (prefix)',
    serviceEndpointLabel: 'Endpoint',
    serviceItemsLabel: 'Published items',
    serviceCreatedLabel: 'Created at',
    pageLabel: 'Page',
  },
  pt: {
    docTitle: 'Search Link · Relatório de tráfego',
    subtitleOrg: 'Organização',
    generatedAt: 'Gerado em',
    cardsSectionTitle: 'Imagem visual dos cartões',
    totalLabel: 'No total',
    minuteLabel: 'Requisições por minuto',
    hourLabel: 'Por hora',
    dayLabel: 'No dia',
    monthlyServiceLabel: 'Uso mensal do serviço',
    planFree: 'Plano gratuito',
    planPlus: 'Plano Plus',
    planPlusMax: 'Plano Plus+',
    planPro: 'Plano Pro',
    planProMax: 'Plano Pro+',
    metricsSectionTitle: 'Métricas de consumo em tempo real',
    metricTotal: 'Requisições totais do serviço',
    metricMinute: 'Requisições no minuto atual (UTC)',
    metricHour: 'Requisições na hora atual (UTC)',
    metricDay: 'Requisições no dia atual (UTC)',
    metricServiceMonth: 'Requisições do serviço no mês (UTC)',
    metricAccountMonth: 'Consumo mensal compartilhado da conta',
    metricRemainingPlan: 'Requisições restantes do plano ativo',
    limitsSectionTitle: 'Regras de limite e proteção',
    limitMinute: 'Limite por minuto',
    limitHour: 'Limite por hora',
    limitDay: 'Limite diário',
    limitAntiBurst: 'Bloqueio anti-rajadas',
    limitQuickSecurity: 'Segurança rápida (POST HMAC-SHA256)',
    enabledText: 'Ativado',
    disabledText: 'Desativado',
    armedText: 'Armada (ativa)',
    standbyText: 'Em espera',
    perSecSuffix: 'req/s',
    suspendSectionTitle: 'Status de disponibilidade (Suspender)',
    suspendStateLabel: 'Status do tráfego',
    suspendStatePaused: 'Pausado (HTTP 503)',
    suspendStateOperational: 'Operacional (normal)',
    suspendTimerLabel: 'Temporizador de reativação',
    suspendTimerNone: 'Sem pausa ativa',
    suspendTimerIndefinite: 'Manual até clicar em Retomar',
    suspendMessageLabel: 'Mensagem 503',
    serviceSectionTitle: 'Detalhes técnicos do serviço',
    serviceNameLabel: 'Serviço',
    serviceSlugLabel: 'Identificador (slug)',
    serviceStatusLabel: 'Status do serviço',
    serviceStatusActive: 'Ativo',
    serviceStatusInactive: 'Desativado',
    serviceKeyLabel: 'API Key (prefixo)',
    serviceEndpointLabel: 'Endpoint',
    serviceItemsLabel: 'Itens publicados',
    serviceCreatedLabel: 'Criado em',
    pageLabel: 'Página',
  },
};

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawGlowingMetricCard(
  ctx: CanvasRenderingContext2D,
  options: {
    x: number;
    y: number;
    width: number;
    height: number;
    radius: number;
    label: string;
    value: string;
    phaseIndex: number;
  },
): void {
  const { x, y, width, height, radius, label, value, phaseIndex } = options;

  // Outer perimeter gradient matching .traffic-card-shell + .traffic-card-glow
  const grad =
    phaseIndex % 2 === 0
      ? ctx.createLinearGradient(x, y, x + width, y + height)
      : ctx.createLinearGradient(x + width, y, x, y + height);
  grad.addColorStop(0, 'rgba(59, 130, 246, 0.78)');
  grad.addColorStop(0.35, 'rgba(16, 185, 129, 0.86)');
  grad.addColorStop(0.7, 'rgba(203, 213, 225, 0.92)');
  grad.addColorStop(1, 'rgba(59, 130, 246, 0.55)');

  drawRoundedRectPath(ctx, x, y, width, height, radius);
  ctx.fillStyle = grad;
  ctx.fill();

  // Inner crisp white surface (1.5px border thickness)
  const inset = 1.5;
  drawRoundedRectPath(
    ctx,
    x + inset,
    y + inset,
    width - inset * 2,
    height - inset * 2,
    Math.max(4, radius - inset),
  );
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  // Label (muted slate)
  ctx.fillStyle = '#64748b';
  ctx.font = '600 13px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(label, x + 16, y + 16, width - 32);

  // Value (bold tabular dark slate)
  ctx.fillStyle = '#020617';
  ctx.font = '700 32px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.textBaseline = 'bottom';
  ctx.fillText(value, x + 16, y + height - 16, width - 32);
}

function renderTrafficCardsSnapshotImage(input: {
  labels: TrafficPdfLabels;
  planLabel: string;
  totalRequests: number;
  hourlyRequests: number;
  dailyRequests: number;
  remainingPlanRequests: number;
  minuteRequests: number;
  monthlyServiceRequests: number;
}): { dataUrl: string; aspectRatio: number } {
  const logicalWidth = 760;
  const logicalHeight = 264;
  const scale = 3;

  const canvas = document.createElement('canvas');
  canvas.width = logicalWidth * scale;
  canvas.height = logicalHeight * scale;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { dataUrl: '', aspectRatio: logicalHeight / logicalWidth };
  }

  ctx.scale(scale, scale);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, logicalWidth, logicalHeight);

  const gap = 14;
  const row1Height = 122;
  const row2Height = 122;
  const cardWidth4 = (logicalWidth - gap * 3) / 4;

  const row1Cards = [
    { label: input.labels.totalLabel, value: String(input.totalRequests) },
    { label: input.labels.hourLabel, value: String(input.hourlyRequests) },
    { label: input.labels.dayLabel, value: String(input.dailyRequests) },
    { label: input.planLabel, value: String(input.remainingPlanRequests) },
  ];

  row1Cards.forEach((card, idx) => {
    drawGlowingMetricCard(ctx, {
      x: idx * (cardWidth4 + gap),
      y: 2,
      width: cardWidth4,
      height: row1Height,
      radius: 16,
      label: card.label,
      value: card.value,
      phaseIndex: idx,
    });
  });

  // Row 2: Focused wide card for minute + monthly service requests
  const cardWidth2 = (logicalWidth - gap) / 2;
  drawGlowingMetricCard(ctx, {
    x: 0,
    y: row1Height + gap + 2,
    width: cardWidth2,
    height: row2Height,
    radius: 20,
    label: input.labels.minuteLabel,
    value: String(input.minuteRequests),
    phaseIndex: 4,
  });

  drawGlowingMetricCard(ctx, {
    x: cardWidth2 + gap,
    y: row1Height + gap + 2,
    width: cardWidth2,
    height: row2Height,
    radius: 20,
    label: input.labels.monthlyServiceLabel,
    value: String(input.monthlyServiceRequests),
    phaseIndex: 5,
  });

  return {
    dataUrl: canvas.toDataURL('image/png'),
    aspectRatio: logicalHeight / logicalWidth,
  };
}

function formatHms(seconds: number): string {
  const safe = Math.max(0, Math.trunc(seconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatNumber(n: number, locale: SupportedLocale): string {
  const intlLocale = locale === 'es' ? 'es-CO' : locale === 'pt' ? 'pt-BR' : 'en-US';
  return new Intl.NumberFormat(intlLocale).format(Math.max(0, Math.trunc(n)));
}

function sanitizePdfFilenameSlug(raw: string): string {
  const clean = raw
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || 'servicio';
}

function triggerPdfBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function downloadServiceTrafficReportPdf(input: {
  service: OrganizationServiceItem;
  organizationName: string;
  totalAccountRequests: number;
  planTier: PlanTier;
  locale: SupportedLocale;
}): Promise<void> {
  const { service, organizationName, totalAccountRequests, planTier, locale } = input;
  const labels = PDF_LABELS[locale] ?? PDF_LABELS.es;

  const [metricsRes, limitsRes, suspendRes] = await Promise.all([
    fetchServiceTrafficMetrics(service.id),
    fetchServiceTrafficLimits(service.id),
    fetchServiceTrafficSuspend(service.id),
  ]);

  const activePlanTier: PlanTier =
    metricsRes?.planTier ?? limitsRes?.planTier ?? planTier;
  const planLimits = CLIENT_PLAN_LIMITS_BY_TIER[activePlanTier];

  const baseRequests =
    typeof service.requestsCount === 'number' && Number.isFinite(service.requestsCount)
      ? Math.max(0, Math.trunc(service.requestsCount))
      : 0;
  const fallbackAccountUsed = Number.isFinite(totalAccountRequests)
    ? Math.max(0, Math.trunc(totalAccountRequests))
    : 0;

  const metrics = metricsRes?.metrics;
  const totalRequests = metrics
    ? Math.max(baseRequests, metrics.totalRequests)
    : baseRequests;
  const minuteRequests = metrics ? metrics.minuteRequests : 0;
  const hourlyRequests = metrics ? metrics.hourlyRequests : 0;
  const dailyRequests = metrics ? metrics.dailyRequests : 0;
  const monthlyServiceRequests = metrics ? metrics.monthlyServiceRequests : 0;
  const accountMonthlyRequests =
    metrics && metrics.hasCountersTable && metrics.hasMonthCounter
      ? metrics.accountMonthlyRequests
      : fallbackAccountUsed;
  const remainingPlanRequests = Math.max(
    0,
    planLimits.maxApiRequestsMonthly - accountMonthlyRequests,
  );

  const planLabel =
    activePlanTier === 'pro_max'
      ? labels.planProMax
      : activePlanTier === 'pro'
        ? labels.planPro
        : activePlanTier === 'plus_max'
          ? labels.planPlusMax
          : activePlanTier === 'plus'
            ? labels.planPlus
            : labels.planFree;

  const rule = limitsRes?.rule;
  const perMinuteLimit = rule ? rule.perMinuteLimit : planLimits.maxRequestsPerMinute;
  const perHourLimit = rule ? rule.perHourLimit : planLimits.maxRequestsPerHour;
  const dailyLimit = rule ? rule.dailyLimit : planLimits.maxRequestsPerDay;
  const antiBurstEnabled = rule ? Boolean(rule.antiBurstEnabled) : false;
  const antiBurstMaxPerSec =
    (CLIENT_ANTI_BURST_BY_TIER[activePlanTier] ?? CLIENT_ANTI_BURST_BY_TIER.free)
      .maxPerSecond;
  const quickSecurityEnabled = rule ? Boolean(rule.quickSecurityEnabled) : false;

  const suspend = suspendRes?.suspend;
  const isSuspended = suspend ? Boolean(suspend.isSuspended) : false;
  const remainingSeconds =
    isSuspended && suspend?.suspendedUntil && Date.parse(suspend.suspendedUntil) > Date.now()
      ? Math.max(1, Math.ceil((Date.parse(suspend.suspendedUntil) - Date.now()) / 1000))
      : null;
  const suspendTimerText = !isSuspended
    ? labels.suspendTimerNone
    : remainingSeconds !== null
      ? formatHms(remainingSeconds)
      : labels.suspendTimerIndefinite;
  const suspendMessageText =
    suspend?.suspendMessage?.trim() || suspend?.defaultMessage || '-';

  const cardsImage = renderTrafficCardsSnapshotImage({
    labels,
    planLabel,
    totalRequests,
    hourlyRequests,
    dailyRequests,
    remainingPlanRequests,
    minuteRequests,
    monthlyServiceRequests,
  });

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;
  let cursorY = 18;

  const ensureSpace = (neededMm: number) => {
    if (cursorY + neededMm > pageHeight - 18) {
      doc.addPage();
      cursorY = 18;
    }
  };

  const now = new Date();
  const intlLocale = locale === 'es' ? 'es-CO' : locale === 'pt' ? 'pt-BR' : 'en-US';
  const generatedText = `${now.toLocaleString(intlLocale)} (UTC ${now.toISOString().slice(0, 19).replace('T', ' ')})`;

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text(labels.docTitle, marginX, cursorY);
  cursorY += 6.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  const serviceHeaderLine = `${service.name}  ·  ${labels.subtitleOrg}: ${organizationName || '-'}`;
  const wrappedHeader = doc.splitTextToSize(serviceHeaderLine, contentWidth) as string[];
  doc.text(wrappedHeader, marginX, cursorY);
  cursorY += wrappedHeader.length * 4.5;

  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`${labels.generatedAt}: ${generatedText}`, marginX, cursorY);
  cursorY += 4.5;

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.35);
  doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
  cursorY += 7;

  // Section 1: Visual Cards Image
  if (cardsImage.dataUrl) {
    const imgWidth = contentWidth;
    const imgHeight = imgWidth * cardsImage.aspectRatio;
    ensureSpace(imgHeight + 12);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(labels.cardsSectionTitle, marginX, cursorY);
    cursorY += 4;

    doc.addImage(cardsImage.dataUrl, 'PNG', marginX, cursorY, imgWidth, imgHeight);
    cursorY += imgHeight + 8;
  }

  const drawKeyValueSection = (
    title: string,
    rows: Array<{ label: string; value: string }>,
  ) => {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(title, marginX, cursorY);
    cursorY += 3;

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
    cursorY += 5;

    const labelColWidth = 76;
    const valueColX = marginX + labelColWidth + 4;
    const valueMaxWidth = contentWidth - labelColWidth - 4;

    for (const row of rows) {
      const wrappedVal = doc.splitTextToSize(row.value || '-', valueMaxWidth) as string[];
      const rowHeight = Math.max(5.5, wrappedVal.length * 4.4 + 2.2);
      ensureSpace(rowHeight + 2);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      doc.text(row.label, marginX, cursorY);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text(wrappedVal, valueColX, cursorY);

      cursorY += rowHeight - 0.5;
      doc.setDrawColor(241, 245, 249);
      doc.setLineWidth(0.2);
      doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
      cursorY += 4.2;
    }

    cursorY += 4;
  };

  // Section 2: Metrics
  drawKeyValueSection(labels.metricsSectionTitle, [
    { label: labels.metricTotal, value: formatNumber(totalRequests, locale) },
    { label: labels.metricMinute, value: formatNumber(minuteRequests, locale) },
    { label: labels.metricHour, value: formatNumber(hourlyRequests, locale) },
    { label: labels.metricDay, value: formatNumber(dailyRequests, locale) },
    {
      label: labels.metricServiceMonth,
      value: formatNumber(monthlyServiceRequests, locale),
    },
    {
      label: labels.metricAccountMonth,
      value: `${formatNumber(accountMonthlyRequests, locale)} / ${formatNumber(planLimits.maxApiRequestsMonthly, locale)} (${planLabel})`,
    },
    {
      label: labels.metricRemainingPlan,
      value: formatNumber(remainingPlanRequests, locale),
    },
  ]);

  // Section 3: Rate limits & protections
  drawKeyValueSection(labels.limitsSectionTitle, [
    {
      label: labels.limitMinute,
      value: `${formatNumber(perMinuteLimit, locale)} / ${formatNumber(planLimits.maxRequestsPerMinute, locale)}`,
    },
    {
      label: labels.limitHour,
      value: `${formatNumber(perHourLimit, locale)} / ${formatNumber(planLimits.maxRequestsPerHour, locale)}`,
    },
    {
      label: labels.limitDay,
      value: `${formatNumber(dailyLimit, locale)} / ${formatNumber(planLimits.maxRequestsPerDay, locale)}`,
    },
    {
      label: labels.limitAntiBurst,
      value: antiBurstEnabled
        ? `${labels.enabledText} (${antiBurstMaxPerSec} ${labels.perSecSuffix})`
        : labels.disabledText,
    },
    {
      label: labels.limitQuickSecurity,
      value: quickSecurityEnabled ? labels.armedText : labels.standbyText,
    },
  ]);

  // Section 4: Suspend state
  drawKeyValueSection(labels.suspendSectionTitle, [
    {
      label: labels.suspendStateLabel,
      value: isSuspended ? labels.suspendStatePaused : labels.suspendStateOperational,
    },
    { label: labels.suspendTimerLabel, value: suspendTimerText },
    { label: labels.suspendMessageLabel, value: suspendMessageText },
  ]);

  // Section 5: Service technical details (with masked prefix only, never secrets)
  const maskedPrefix = service.keyPrefix
    ? `${service.keyPrefix}...`
    : service.apiKey
      ? `${service.apiKey.slice(0, 12)}...`
      : 'sl_core_...';
  const createdFormatted = service.createdAt
    ? new Date(service.createdAt).toLocaleString(intlLocale)
    : '-';

  drawKeyValueSection(labels.serviceSectionTitle, [
    { label: labels.serviceNameLabel, value: service.name },
    { label: labels.serviceSlugLabel, value: service.slug || '-' },
    {
      label: labels.serviceStatusLabel,
      value:
        service.isActive === false
          ? labels.serviceStatusInactive
          : labels.serviceStatusActive,
    },
    { label: labels.serviceKeyLabel, value: maskedPrefix },
    { label: labels.serviceEndpointLabel, value: service.endpointUrl || '-' },
    {
      label: labels.serviceItemsLabel,
      value: formatNumber(
        Array.isArray(service.products) ? service.products.length : service.itemCount,
        locale,
      ),
    },
    { label: labels.serviceCreatedLabel, value: createdFormatted },
  ]);

  // Page numbers
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Search Link · ${labels.pageLabel} ${p} / ${totalPages}`,
      marginX,
      pageHeight - 10,
    );
  }

  const datePart = now.toISOString().slice(0, 10);
  const slugPart = sanitizePdfFilenameSlug(service.slug || service.name);
  const pdfBlob = doc.output('blob');
  triggerPdfBlobDownload(pdfBlob, `trafico-${slugPart}-${datePart}.pdf`);
}
