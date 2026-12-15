import type { SupportedLocale } from '../lib/i18n';

export interface PlatformReleaseCopy {
  title: string;
  body: string;
}

export interface PlatformReleaseItem {
  id: string;
  publishedAt: number;
  emoji: string;
  actionRoute?: string;
  es: PlatformReleaseCopy;
  en: PlatformReleaseCopy;
  pt: PlatformReleaseCopy;
}

export const PLATFORM_RELEASES: PlatformReleaseItem[] = [
  {
    id: '2026-rel-traffic-antiburst',
    publishedAt: Date.UTC(2026, 10, 26, 16, 0, 0),
    emoji: '🛡️',
    actionRoute: '/documentacion-trafico',
    es: {
      title: 'Nuevo bloqueo anti-ráfagas y Seguridad rápida',
      body: 'Ahora puedes proteger cada servicio contra ráfagas rápidas, bucles repetidos y peticiones automáticas insistentes desde Tráfico → Limitar. También añadimos Seguridad rápida con firma HMAC-SHA256 para autenticar peticiones desde tu propio servidor.',
    },
    en: {
      title: 'New anti-burst protection and Quick Security',
      body: 'You can now protect each service against sudden bursts, repeated loops, and insistent bots from Traffic → Limit. We also added HMAC-SHA256 Quick Security so requests from your own server stay verified.',
    },
    pt: {
      title: 'Nova proteção anti-rajadas e Segurança rápida',
      body: 'Agora você pode proteger cada serviço contra rajadas repentinas, loops repetidos e bots insistentes em Tráfego → Limitar. Também adicionamos Segurança rápida com assinatura HMAC-SHA256 para autenticar o seu servidor.',
    },
  },
  {
    id: '2026-rel-image-editing',
    publishedAt: Date.UTC(2026, 10, 29, 15, 0, 0),
    emoji: '🖼️',
    actionRoute: '/documentacion-edicion-de-imagenes',
    es: {
      title: 'Nueva función: Edición de imágenes y su documentación',
      body: 'Ya puedes reemplazar cualquier producto desde Organización → Edición subiendo una nueva imagen o pegando su URL. El proceso comprime en tu navegador, actualiza R2 y vuelve a mapear con IA en segundos. Consulta también la Documentación de ediciones de imágenes en el menú.',
    },
    en: {
      title: 'New feature: Image Editing and documentation',
      body: 'You can now replace any product image from Organization → Edit by uploading a file or pasting an image URL. The pipeline compresses in your browser, updates R2, and re-maps with AI in seconds. You can also read the Image Editing documentation in the menu.',
    },
    pt: {
      title: 'Novo recurso: Edição de imagens e documentação',
      body: 'Agora você pode substituir qualquer produto em Organização → Edição enviando uma imagem ou colando uma URL. O processo comprime no navegador, atualiza o R2 e remapeia com IA em segundos. Confira também a Documentação de edição de imagens no menu.',
    },
  },
  {
    id: '2026-rel-notifications-center',
    publishedAt: Date.UTC(2026, 11, 2, 9, 0, 0),
    emoji: '🔔',
    es: {
      title: 'Notificaciones oficiales de BotVex API',
      body: 'Estrenamos el centro oficial de Notificaciones para avisarte en todo momento sobre tus servicios nuevos, ediciones de imágenes, límites de tráfico, seguridad anti-ráfagas, conexiones de servidor propio y mejoras de la plataforma.',
    },
    en: {
      title: 'Official BotVex API Notifications',
      body: 'We launched the official Notifications center to keep you informed about new services, image edits, traffic limits, anti-burst security, connected server updates, and new platform improvements.',
    },
    pt: {
      title: 'Notificações oficiais da BotVex API',
      body: 'Lançamos a central oficial de Notificações para avisar sobre novos serviços, edições de imagens, limites de tráfego, proteção anti-ráfagas, atualizações do servidor conectado e melhorias na plataforma.',
    },
  },
  {
    id: '2026-rel-botvex-api-identity',
    publishedAt: Date.UTC(2026, 11, 8, 9, 0, 0),
    emoji: '⚡',
    actionRoute: '/search-link-core',
    es: {
      title: 'Identidad oficial: BotVex API operada por Search Link Core',
      body: 'La plataforma adopta el nombre oficial BotVex API (junto con BotVex Asistente) y publica la documentación oficial de nuestra empresa matriz Search Link Core, conservando intactos tu logotipo, claves API y endpoints.',
    },
    en: {
      title: 'Official identity: BotVex API operated by Search Link Core',
      body: 'The platform adopts the official name BotVex API (alongside BotVex AI) and publishes the official documentation of our parent company Search Link Core, while keeping your logo, API keys, and endpoints intact.',
    },
    pt: {
      title: 'Identidade oficial: BotVex API operada pela Search Link Core',
      body: 'A plataforma adota o nome oficial BotVex API (junto com BotVex Asistente) e publica a documentação oficial da empresa matriz Search Link Core, mantendo intactos o logotipo, as API Keys e os endpoints.',
    },
  },
];

export function getLocalizedReleaseCopy(
  release: PlatformReleaseItem,
  locale: SupportedLocale,
): PlatformReleaseCopy {
  if (locale === 'en') return release.en;
  if (locale === 'pt') return release.pt;
  return release.es;
}
