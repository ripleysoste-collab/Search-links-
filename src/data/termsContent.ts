import type { SupportedLocale } from '../lib/i18n';
import type { PrivacyPolicyDocument } from './privacyPolicyContent';

export const TERMS_AND_CONDITIONS_CONTENT: Record<SupportedLocale, PrivacyPolicyDocument> = {
  es: {
    documentTitle: 'Términos y condiciones',
    documentCategory: 'Documentación legal y condiciones del servicio',
    effectiveLabel: 'Última actualización',
    effectiveDate: '27 de diciembre de 2026',
    versionLabel: 'Versión',
    version: '1.4',
    appliesToLabel: 'Ámbito',
    appliesTo: 'BotVex API, Documentación Cloud API y BotVex Asistente',
    backLabel: 'Cerrar',
    tocHeading: 'Contenido del documento',
    mobileTocToggleLabel: 'Índice de secciones',
    leadSummary:
      'Estos Términos y condiciones regulan el acceso y uso de la plataforma BotVex API (operada por Search Link Core), incluyendo la extracción de recursos web, la optimización y alojamiento multimedia, los endpoints de Cloud API (compresión WebP, nube R2, voz, texto y visión) y BotVex Asistente.',
    sections: [
      {
        id: 'aceptacion-de-los-terminos',
        number: '01',
        title: 'Aceptación de las condiciones y naturaleza del servicio',
        paragraphs: [
          'Al navegar por BotVex API, utilizar la barra de extracción pública, iniciar sesión mediante Google OAuth o integrar cualquier endpoint de BotVex API, el usuario acepta quedar vinculado por los presentes Términos y condiciones y por las Políticas de privacidad y uso vigentes.',
          'BotVex API, plataforma operada por Search Link Core, ofrece infraestructura técnica automatizada orientada a comercios, organizaciones y desarrolladores para transformar páginas web o lotes de imágenes en catálogos estructurados consultables mediante API e procesamiento automatizado conversacional. Search Link Core y BotVex API actúan exclusivamente como proveedores de herramientas tecnológicas de procesamiento y no como intermediarios comerciales, vendedores directos ni garantes de las transacciones entre tus clientes finales y tu organización.',
        ],
      },
      {
        id: 'elegibilidad-y-cuentas',
        number: '02',
        title: 'Elegibilidad, registro y veracidad de la cuenta',
        paragraphs: [
          'Para crear una cuenta autenticada en BotVex API debes ser mayor de 18 años o contar con plena capacidad legal para contratar y operar servicios digitales en tu jurisdicción. Si utilizas la plataforma en representación de una persona jurídica o comercio, declaras tener facultades suficientes para obligar a dicha entidad bajo estos términos.',
          'El acceso autenticado se realiza únicamente mediante Google OAuth. Eres responsable exclusivo de mantener la seguridad de tu cuenta de Google, de la veracidad del nombre y logotipo configurados en tu panel de Organización y de toda actividad ejecutada bajo tus credenciales o claves API emitidas.',
          'Al registrarte en BotVex API, aceptas recibir correos electrónicos transaccionales esenciales enviados a tu dirección registrada (a través de Resend desde no-reply@botvexapi.com), incluyendo un correo único de bienvenida, avisos de entrada en revisión (con canal de apelación en appeals@botvexapi.com), notificaciones de reactivación y avisos formales de suspensión o bloqueo definitivo. Estas comunicaciones forman parte operativa del servicio y no constituyen publicidad no solicitada.',
        ],
      },
      {
        id: 'licencia-y-uso-permitido',
        number: '03',
        title: 'Licencia de uso y alcance técnico permitido',
        paragraphs: [
          'Sujeto al cumplimiento íntegro de estas condiciones, Search Link Core te otorga una licencia limitada, no exclusiva, revocable e intransferible para utilizar la aplicación web BotVex API y consultar tus servicios conforme a los límites técnicos de tu plan vigente.',
          'No está permitido ceder, revender la infraestructura bruta como servicio autónomo sin valor agregado propio, realizar ingeniería inversa no autorizada sobre los flujos privados del servidor, intentar acceder a datos de otras organizaciones ni automatizar peticiones masivas fuera de los endpoints oficiales documentados.',
        ],
      },
      {
        id: 'responsabilidad-sobre-urls-e-imagenes',
        number: '04',
        title: 'Responsabilidad sobre URLs, imágenes y derechos de terceros',
        paragraphs: [
          'El usuario conserva la titularidad jurídica de los catálogos, fotografías comerciales y textos que aporte o genere para su organización, y declara de forma expresa al confirmar cada lote que posee los derechos de propiedad intelectual, licencias comerciales o autorizaciones vigentes sobre cualquier sitio web cuya URL pegue en la plataforma o sobre cualquier imagen que suba desde su dispositivo.',
          'Al confirmar el procesamiento, otorgas a BotVex API únicamente una licencia técnica limitada y revocable para optimizar, alojar en Cloudflare R2 y distribuir dichos recursos a través de tus endpoints o servidor externo. Queda estrictamente prohibido usar el extractor para apropiarse indebidamente de catálogos de competidores sin permiso o eludir restricciones de acceso; el usuario asume toda responsabilidad y mantendrá indemne a Search Link Core y a BotVex API frente a reclamaciones de terceros sobre los contenidos que procese.',
        ],
      },
      {
        id: 'cuotas-y-limites-operativos',
        number: '05',
        title: 'Cuotas operativas, plan gratuito y control antiabuso',
        paragraphs: [
          'BotVex API aplica límites técnicos para preservar la estabilidad compartida de la infraestructura:',
        ],
        bullets: [
          'Modo visitante (sin inicio de sesión): permite realizar pruebas limitadas de extracción directa de imágenes desde URLs públicas (máximo 10 imágenes visibles por consulta y límite por dirección IP/cookie firmada), sin almacenamiento en la nube ni mapeo con procesamiento automatizado.',
          'Cuenta gratuita autenticada: habilita la compresión WebP, almacenamiento en Cloudflare R2, indexación semántica con IA, endpoints de BotVex API (hasta 20 imágenes de catálogo) y acceso completo de prueba a Cloud API conforme a las cuotas del plan Gratuito detalladas en Documentación Cloud API.',
          'Simulador BotVex Asistente: sujeto a límites diarios razonables de consultas por navegador/sesión para evitar saturación automatizada.',
          'Prohibición de evasión y conservación antifraude de cuota gratuita: queda prohibido crear múltiples cuentas automatizadas, rotar proxies o borrar cuentas o archivos de almacenamiento para reiniciar créditos gratuitos. Si una cuenta en plan gratuito borra imágenes de R2 o elimina definitivamente su cuenta, BotVex API conserva únicamente un registro mínimo cifrado por hash SHA-256 de las cuotas gratuitas ya consumidas para aplicarlo si vuelve a registrarse con el mismo correo. Quienes eliminen una cuenta con suscripción de pago activa (Plus, Plus+, Pro o Pro+) pierden de inmediato su plan activo restante, su suscripción activa se cancela inmediatamente para evitar cobros futuros y, si regresan posteriormente, iniciarán normalmente en el Plan Gratuito.',
        ],
      },
      {
        id: 'api-keys-y-botvex-api',
        number: '06',
        title: 'Credenciales BotVex API, Cloud API y seguridad operativa',
        paragraphs: [
          'Cada servicio de catálogo dispone de una clave API con prefijo slk_, y cada cuenta dispone además de una llave maestra de Cloud API con prefijo sl_cloud_. Por seguridad criptográfica, la clave completa se exhibe una sola vez en el momento de su generación o rotación; BotVex API almacena únicamente su hash SHA-256.',
          'Debes resguardar tus claves API en entornos privados del lado del servidor y nunca exponerlas en código público o repositorios abiertos. Si sospechas que una clave ha sido comprometida, debes rotarla de inmediato o desactivar el servicio afectado desde tu panel de Organización o Cloud API. BotVex API no responde por consumos ni exposiciones derivadas de la divulgación negligente de tus credenciales.',
        ],
      },
      {
        id: 'contenido-prohibido-y-reversion',
        number: '07',
        title: 'Contenido prohibido, bloqueo de dominios y reversión automática',
        paragraphs: [
          'Está terminantemente prohibido procesar a través de BotVex API o Cloud API material pornográfico, desnudez sexualizada explícita, explotación o abuso sexual, violencia letal o gráfica extrema, armas ensanguentadas, mutilaciones, restos humanos, incitación al odio, estafas o contenido ilegal.',
          'BotVex API aplica filtros automáticos de bloqueo inmediato de dominios incompatibles y evaluación visual multimodal sobre las imágenes enviadas al procesamiento en segundo plano. Cuando un lote infringe nuestras políticas de seguridad, aceptas expresamente que la plataforma detenga el trabajo de inmediato, elimine las imágenes implicadas de Cloudflare R2 y revierta cualquier registro provisional asociado sin derecho a compensación.',
          'Las instrucciones personalizadas (tanto las locales de catálogo como las Instrucciones de texto y visión guardadas en Cloud API) sirven únicamente para usos legítimos de negocio. Ninguna instrucción del usuario puede anular, flexibilizar ni eludir nuestras Políticas de contenido.',
        ],
      },
      {
        id: 'propiedad-intelectual-de-botvex-api',
        number: '08',
        title: 'Propiedad intelectual de Search Link Core y BotVex API',
        paragraphs: [
          'La marca BotVex API, el nombre empresarial Search Link Core, el logotipo geométrico, la interfaz visual, el código fuente del sitio web, la arquitectura de colas, los prompts de clasificación y el diseño de los endpoints de BotVex API son propiedad exclusiva de Search Link Core o de sus respectivos licenciantes, y se encuentran protegidos por las leyes aplicables de propiedad intelectual y derechos de autor.',
          'Nada en estos términos transfiere al usuario derecho alguno sobre nuestras marcas, diseño o infraestructura más allá del uso funcional autorizado mientras su cuenta permanezca activa.',
        ],
      },
      {
        id: 'disponibilidad-y-limitacion-de-responsabilidad',
        number: '09',
        title: 'Disponibilidad, Modo Agencia y limitación de responsabilidad',
        paragraphs: [
          'BotVex API se presta "tal cual" y "según disponibilidad". Aunque diseñamos la plataforma con colas resilientes, cachés de protección, failover multi-proveedor y almacenamiento redundante, ciertas operaciones dependen de proveedores externos especializados (Supabase, Cloudflare, Render, Google Gemini, Groq y OpenRouter) así como de la disponibilidad de las páginas o URLs que el usuario decida consultar.',
          'Cuando conectes tu propio servidor mediante Modo Agencia (Conecta tu servidor), la operación, seguridad, verificación de firma criptográfica y manejo de datos dentro de dicho servidor externo recaen exclusivamente bajo tu responsabilidad. Asimismo, respetamos solicitudes verificadas de retirada DMCA o exclusión inmediata de dominios.',
          'En la máxima medida permitida por la ley aplicable, Search Link Core y BotVex API no serán responsables por pérdidas indirectas, lucro cesante, interrupciones de servidores externos, sitios web de terceros ni decisiones comerciales tomadas a partir de respuestas generadas por IA, limitándose cualquier eventual responsabilidad directa acumulada al monto efectivamente pagado por el usuario durante los últimos tres (3) meses previos al evento (siendo cero en modalidad gratuita o visitante).',
        ],
      },
      {
        id: 'suspension-modificaciones-y-vigencia',
        number: '10',
        title: 'Suspensión, eliminación definitiva de cuentas y actualización de estos términos',
        paragraphs: [
          'Puedes dejar de utilizar BotVex API, desactivar tus servicios públicos o rotar tus credenciales en cualquier momento directamente desde tu cuenta autenticada. Search Link Core y BotVex API se reservan el derecho total e incondicional de suspender, bloquear y eliminar definitivamente cualquier cuenta, dirección IP, servicio, clave API y archivo almacenado cuando se incumplan estos Términos y condiciones, se vulneren las Políticas de contenido o se comprometa la seguridad e integridad de la plataforma o los derechos de terceros.',
          'En particular, mantenemos tolerancia cero frente a denuncias verificadas de uso no autorizado de imágenes (derechos de autor) y frente a la suplantación de identidad o falsificación de rostros (incluidas denuncias recibidas en report@botvexapi.com). Toda cuenta denunciada y verificada ingresa de inmediato en etapa de revisión; si se comprueba falsificación, suplantación o infracción grave, no habrá apelaciones ni posibilidad alguna de reactivación y la cuenta será eliminada definitivamente. Todas las decisiones de revisión, reactivación y bloqueo definitivo se notifican también por correo electrónico transaccional a la dirección asociada a la cuenta (apelaciones durante revisión activa únicamente en appeals@botvexapi.com).',
          'Podemos actualizar estos Términos y condiciones para reflejar nuevas capacidades técnicas, ajustes de cuotas o cambios regulatorios. La versión vigente se identificará siempre mediante la fecha de actualización indicada al final de este documento; el uso continuado de BotVex API tras una actualización implica la aceptación de las condiciones revisadas.',
        ],
      },
    ],
    footerNote:
      'BotVex API (Search Link Core) · Términos y condiciones. Este documento se aplica de forma conjunta con nuestras Políticas de privacidad y uso, Políticas de contenido, Políticas de cookies, Propiedad intelectual, límites y responsabilidad, Modo Agencia y Responsabilidad y propiedad en Modo Agencia.',
  },

  en: {
    documentTitle: 'Terms and Conditions',
    documentCategory: 'Legal Documentation and Service Terms',
    effectiveLabel: 'Last updated',
    effectiveDate: 'December 27, 2026',
    versionLabel: 'Version',
    version: '1.4',
    appliesToLabel: 'Scope',
    appliesTo: 'BotVex API, Cloud API Documentation, and BotVex AI',
    backLabel: 'Close',
    tocHeading: 'Document contents',
    mobileTocToggleLabel: 'Section index',
    leadSummary:
      'These Terms and Conditions govern your access to and use of the BotVex API platform (operated by Search Link Core), including webpage image extraction, media optimization and hosting, Cloud API endpoints (WebP compression, R2 storage, voice, text, and vision), and BotVex AI.',
    sections: [
      {
        id: 'acceptance-of-terms',
        number: '01',
        title: 'Acceptance of terms and nature of the service',
        paragraphs: [
          'By browsing BotVex API, submitting URLs in the public extractor, signing in with Google OAuth, or integrating any BotVex API endpoint, you agree to be bound by these Terms and Conditions and our applicable Privacy and Usage Policies.',
          'BotVex API, operated by Search Link Core, provides automated technical infrastructure enabling merchants, organizations, and developers to convert webpage assets or image batches into structured catalogs queryable via API and conversational AI. Search Link Core and BotVex API act solely as technical processing providers and do not act as commercial brokers, merchants of record, or parties to transactions between you and your end customers.',
        ],
      },
      {
        id: 'eligibility-and-accounts',
        number: '02',
        title: 'Eligibility, registration, and account accuracy',
        paragraphs: [
          'To register an authenticated BotVex API account, you must be at least 18 years old or have full legal capacity to enter into binding agreements in your jurisdiction. If you use BotVex API on behalf of a company or organization, you represent that you are authorized to bind that entity to these terms.',
          'Authenticated access is provided exclusively through Google OAuth. You are solely responsible for safeguarding your Google account, ensuring the accuracy of your Organization profile details, and all actions performed using your session or issued API keys.',
          'By registering for BotVex API, you agree to receive essential transactional emails sent to your registered address (via Resend from no-reply@botvexapi.com), including a one-time welcome email, account review notices (with appeals handled exclusively via appeals@botvexapi.com), restoration notices, and formal permanent suspension or blocking notices. These are operational service messages rather than promotional newsletters.',
        ],
      },
      {
        id: 'license-and-permitted-use',
        number: '03',
        title: 'License grant and permitted technical scope',
        paragraphs: [
          'Subject to your ongoing compliance with these terms, Search Link Core grants you a limited, non-exclusive, revocable, non-transferable license to access the BotVex API web application and query your active services within applicable plan limits.',
          'You may not resell raw BotVex API infrastructure as a standalone commodity without authorized integration, reverse engineer proprietary server workflows, attempt unauthorized access to other organizations, or run automated scraping against BotVex API endpoints.',
        ],
      },
      {
        id: 'user-responsibility-for-inputs',
        number: '04',
        title: 'Responsibility for URLs, images, and third-party rights',
        paragraphs: [
          'You retain ownership over the product catalogs, commercial photography, and metadata generated for your organization, and by confirming each batch you expressly warrant that you hold all required intellectual property rights, commercial licenses, or valid authorizations for every webpage URL you submit and every image file you upload.',
          'By confirming processing, you grant BotVex API solely a limited, revocable technical license to optimize, store in Cloudflare R2, and serve those assets via your configured endpoints or external server. Misappropriating third-party catalogs without authorization or bypassing external access controls is strictly prohibited, and you agree to assume sole responsibility and indemnify Search Link Core and BotVex API against any third-party claims arising from your submitted inputs.',
        ],
      },
      {
        id: 'quotas-and-abuse-limits',
        number: '05',
        title: 'Operational quotas, free tier limits, and anti-abuse rules',
        paragraphs: [
          'BotVex API enforces technical boundaries to maintain shared platform stability:',
        ],
        bullets: [
          'Guest mode (unauthenticated): supports limited extraction tests from public URLs (up to 10 preview images per query, subject to IP/signed-cookie limits), without cloud hosting or AI catalog mapping.',
          'Authenticated free plan: provides WebP optimization, Cloudflare R2 storage, AI safety screening and indexing up to 20 catalog images, plus full starter access to Cloud API within Free-tier monthly and per-minute quotas listed in Cloud API Documentation.',
          'BotVex AI simulator: subject to daily conversational rate limits per session/browser to prevent automated abuse.',
          'No circumvention and free-tier quota ledger: creating multiple automated accounts, rotating proxies, or deleting accounts or storage files to reset free credits is strictly prohibited. When a free-tier account purges R2 media or permanently deletes its account, BotVex API retains only a minimal one-way SHA-256 email-hash ledger of consumed free quota to preserve accurate limits if the same email registers again. Accounts holding an active paid subscription (Plus, Plus+, Pro, or Pro+) that are permanently deleted forfeit remaining paid plan time, have their active subscription canceled immediately to prevent any future charges, and start cleanly on the Free plan if later re-registered.',
        ],
      },
      {
        id: 'api-keys-and-security',
        number: '06',
        title: 'BotVex API & Cloud API credentials and key custody',
        paragraphs: [
          'Each catalog service receives an API key prefixed with slk_, and each account receives a master Cloud API key prefixed with sl_cloud_. For cryptographic security, plaintext secrets are displayed only once upon issuance or rotation; only their SHA-256 hashes are retained in storage.',
          'You must store API keys strictly in secure server-side environments and never expose them in public client code or open repositories. If a key is compromised, you must rotate it immediately or deactivate the affected service from your Organization or Cloud API panel.',
        ],
      },
      {
        id: 'prohibited-content-and-rollback',
        number: '07',
        title: 'Prohibited content, domain blocking, and automated rollback',
        paragraphs: [
          'Using BotVex API or Cloud API to process explicit pornography, sexualized nudity, sexual exploitation, extreme graphic violence, bloodied weapons, mutilations, human remains, hate speech, fraud, or unlawful material is strictly forbidden.',
          'BotVex API operates instant domain blocklists and automated multimodal safety inspection across background jobs. If a batch violates our content safety thresholds, you expressly agree that BotVex API may immediately halt processing, purge all associated media from Cloudflare R2, and roll back incomplete database records without liability.',
          'Optional custom instructions (both local catalog rules and persistent Text/Vision Instructions saved in Cloud API) may only assist with legitimate business workflows. No user instruction may ever override, weaken, or bypass our Content Policies.',
        ],
      },
      {
        id: 'intellectual-property',
        number: '08',
        title: 'Search Link Core and BotVex API intellectual property',
        paragraphs: [
          'The BotVex API name, parent company brand Search Link Core, geometric mark, visual interface, application codebase, queue orchestration, classification schemas, and BotVex API design remain the exclusive property of Search Link Core and its licensors, protected under applicable copyright and intellectual property laws.',
          'Nothing in these terms transfers ownership of any Search Link Core or BotVex API software, branding, or infrastructure to you beyond the limited functional access granted while your account remains active.',
        ],
      },
      {
        id: 'availability-and-liability',
        number: '09',
        title: 'Service availability, Agency Mode, and liability limits',
        paragraphs: [
          'BotVex API is provided on an "as is" and "as available" basis. While engineered with resilient background queues, memory caches, multi-provider failover, and redundant object storage, platform execution depends on specialized infrastructure providers (Supabase, Cloudflare, Render, Google Gemini, Groq, and OpenRouter) as well as the availability of third-party URLs submitted by users.',
          'When you connect your own external server under Agency Mode (Connect your server), uptime, security, signature verification, and data handling on that external server remain solely under your responsibility. We also honor verified DMCA takedown and immediate domain opt-out requests.',
          'To the maximum extent permitted by applicable law, Search Link Core and BotVex API shall not be liable for indirect or consequential damages, lost profits, external server outages, third-party websites, or commercial decisions based on AI outputs, and any aggregate direct liability is capped at fees actually paid by you during the three (3) months preceding the claim (zero for free or guest accounts).',
        ],
      },
      {
        id: 'suspension-and-updates',
        number: '10',
        title: 'Suspension, permanent account deletion, and modifications to terms',
        paragraphs: [
          'You may stop using BotVex API, deactivate public services, or rotate API credentials at any time directly from your authenticated workspace. Search Link Core and BotVex API reserve the full, unconditional right to suspend, lock, and permanently delete any account, IP address, service, API key, and stored media whenever a user breaches these Terms and Conditions, violates our Content Policies, infringes third-party rights, or threatens platform integrity.',
          'In particular, we enforce strict zero tolerance on verified reports of unauthorized image use (copyright) and identity impersonation or face falsification (including reports submitted to report@botvexapi.com). Every reported and verified account enters an immediate review stage; once falsification or grave infringement is confirmed, there are no appeals and no possibility of reactivation—the account is permanently deleted. Account review, restoration, and permanent blocking decisions are also formally delivered by transactional email to the registered account address (appeals during active review are handled exclusively at appeals@botvexapi.com).',
          'We may revise these Terms and Conditions periodically to reflect new technical capabilities, quota updates, or legal requirements. The current version is indicated by the update date shown at the bottom of this document; continued use after updates take effect constitutes acceptance of the revised terms.',
        ],
      },
    ],
    footerNote:
      'BotVex API (Search Link Core) · Terms and Conditions. These terms apply alongside our Privacy and Usage Policies, Content Policies, Cookie Policies, Intellectual Property, Limits, and Liability, Agency Mode, and Agency Mode Liability and Intellectual Property.',
  },

  pt: {
    documentTitle: 'Termos e condições',
    documentCategory: 'Documentação jurídica e termos do serviço',
    effectiveLabel: 'Última atualização',
    effectiveDate: '27 de dezembro de 2026',
    versionLabel: 'Versão',
    version: '1.4',
    appliesToLabel: 'Escopo',
    appliesTo: 'BotVex API, Documentação Cloud API e BotVex Asistente',
    backLabel: 'Fechar',
    tocHeading: 'Conteúdo do documento',
    mobileTocToggleLabel: 'Índice de seções',
    leadSummary:
      'Estes Termos e condições regulam o acesso e a utilização da plataforma BotVex API (operada pela Search Link Core), incluindo extração de recursos web, otimização e hospedagem de mídia, endpoints da Cloud API (compressão WebP, nuvem R2, voz, texto e visão) e o BotVex Asistente.',
    sections: [
      {
        id: 'aceitacao-dos-termos',
        number: '01',
        title: 'Aceitação dos termos e natureza do serviço',
        paragraphs: [
          'Ao navegar na BotVex API, utilizar a barra de extração pública, entrar com Google OAuth ou integrar qualquer endpoint da BotVex API, o usuário concorda em vincular-se a estes Termos e condições e às Políticas de privacidade e uso vigentes.',
          'A BotVex API, operada pela Search Link Core, fornece infraestrutura técnica automatizada para que lojistas, organizações e desenvolvedores transformem páginas web ou lotes de imagens em catálogos estruturados consultáveis por API e IA conversacional. A Search Link Core e a BotVex API atuam exclusivamente como provedoras tecnológicas de processamento, não atuando como intermediárias comerciais ou vendedoras diretas nas operações com seus clientes finais.',
        ],
      },
      {
        id: 'elegibilidade-e-contas',
        number: '02',
        title: 'Elegibilidade, cadastro e veracidade da conta',
        paragraphs: [
          'Para criar uma conta autenticada na BotVex API, você deve ter no mínimo 18 anos ou plena capacidade civil para contratar serviços digitais em sua jurisdição. Caso utilize a plataforma em nome de uma empresa ou organização, declara possuir autorização para representá-la.',
          'O acesso autenticado ocorre exclusivamente via Google OAuth. Você é o único responsável pela segurança da sua conta Google, pela veracidade das informações configuradas na Organização e por todas as ações executadas com suas credenciais ou API Keys.',
          'Ao se cadastrar na BotVex API, você concorda em receber e-mails transacionais essenciais enviados para o endereço cadastrado (via Resend a partir de no-reply@botvexapi.com), incluindo um e-mail único de boas-vindas, avisos de entrada em revisão (com apelações tratadas exclusivamente em appeals@botvexapi.com), notificações de reativação e avisos formais de suspensão ou bloqueio definitivo. São comunicações operacionais do serviço, não newsletters promocionais.',
        ],
      },
      {
        id: 'licenca-e-uso-permitido',
        number: '03',
        title: 'Licença de uso e escopo técnico permitido',
        paragraphs: [
          'Observado o cumprimento integral destes termos, a Search Link Core concede uma licença limitada, não exclusiva, revogável e intransferível para acessar a aplicação web BotVex API e consultar seus serviços dentro dos limites técnicos do seu plano.',
          'Não é permitido revender a infraestrutura bruta como serviço isolado, realizar engenharia reversa não autorizada de fluxos privados do servidor, tentar acessar dados de outras organizações ou executar varreduras automatizadas abusivas contra nossos endpoints.',
        ],
      },
      {
        id: 'responsabilidade-sobre-urls-e-imagens',
        number: '04',
        title: 'Responsabilidade sobre URLs, imagens e direitos de terceiros',
        paragraphs: [
          'O usuário mantém a titularidade sobre os catálogos, fotografias comerciais e metadados produzidos para sua organização e declara expressamente, ao confirmar cada lote, que detém os direitos autorais, licenças comerciais ou autorizações válidas sobre cada URL submetida e cada imagem enviada do dispositivo.',
          'Ao confirmar o processamento, você concede à BotVex API apenas uma licença técnica limitada e revogável para otimizar, armazenar no Cloudflare R2 e entregar tais recursos via seus endpoints ou servidor externo. É proibido usar o extrator para copiar catálogos de terceiros sem permissão, assumindo o usuário total responsabilidade e obrigação de indenidade perante a Search Link Core e a BotVex API diante de reclamações de terceiros sobre seus materiais.',
        ],
      },
      {
        id: 'cotas-e-limites-operacionais',
        number: '05',
        title: 'Cotas operacionais, plano gratuito e regras antiabuso',
        paragraphs: [
          'A BotVex API aplica limites técnicos para preservar a estabilidade compartilhada da infraestrutura:',
        ],
        bullets: [
          'Modo visitante (sem login): permite testes limitados de extração direta de URLs públicas (máximo de 10 imagens por consulta, sujeito a controle por IP/cookie assinado), sem hospedagem em nuvem nem mapeamento por IA.',
          'Conta gratuita autenticada: habilita otimização WebP, armazenamento no Cloudflare R2, triagem e indexação de até 20 imagens de catálogo e acesso inicial completo à Cloud API dentro dos limites gratuitos detalhados na Documentação Cloud API.',
          'Simulador BotVex Asistente: sujeito a limites diários razoáveis de consultas por sessão/navegador contra abuso automatizado.',
          'Vedação a burla e registro antifraude de cota gratuita: é estritamente proibido criar múltiplas contas automatizadas, rotacionar proxies ou excluir contas e arquivos para reiniciar créditos gratuitos. Quando uma conta do plano gratuito exclui imagens do R2 ou encerra definitivamente a conta, a BotVex API mantém apenas um registro mínimo por hash SHA-256 das cotas gratuitas já consumidas para preservar os limites reais caso o mesmo e-mail volte a se cadastrar. Contas com assinatura paga ativa (Plus, Plus+, Pro ou Pro+) que forem excluídas definitivamente perdem imediatamente o restante do plano ativo, têm a assinatura ativa cancelada na hora para evitar cobranças futuras e iniciam normalmente no Plano Gratuito caso retornem depois.',
        ],
      },
      {
        id: 'api-keys-e-botvex-api',
        number: '06',
        title: 'Credenciais BotVex API, Cloud API e guarda de segredos',
        paragraphs: [
          'Cada serviço de catálogo recebe uma API Key com prefixo slk_, e cada conta possui também uma chave mestre da Cloud API com prefixo sl_cloud_. Por segurança criptográfica, a chave completa é exibida uma única vez na criação ou rotação; armazenamos apenas seu hash SHA-256.',
          'Você deve manter suas API Keys exclusivamente em ambientes seguros de servidor e nunca expô-las em código público ou repositórios abertos. Diante de qualquer suspeita de comprometimento, rotacione a chave ou desative o serviço imediatamente no painel de Organização ou Cloud API.',
        ],
      },
      {
        id: 'conteudo-proibido-e-reversao',
        number: '07',
        title: 'Conteúdo proibido, bloqueio de domínios e reversão automática',
        paragraphs: [
          'É terminantemente proibido processar na BotVex API ou na Cloud API pornografia explícita, nudez sexualizada, exploração sexual, violência gráfica extrema, armas ensanguentadas, mutilações, cadáveres, discurso de ódio, fraudes ou material ilícito.',
          'A BotVex API aplica bloqueio instantâneo de domínios incompatíveis e inspeção multimodal automatizada no processamento em segundo plano. Caso um lote viole nossas políticas de segurança, você concorda expressamente que a plataforma interrompa imediatamente a fila, exclua todas as imagens relacionadas no Cloudflare R2 e reverta registros provisórios no banco de dados.',
          'Instruções personalizadas (tanto as locais de catálogo quanto as Instruções de texto e visão salvas na Cloud API) servem apenas para usos comerciais legítimos. Nenhuma instrução do usuário pode anular, flexibilizar ou contornar nossas Políticas de conteúdo.',
        ],
      },
      {
        id: 'propriedade-intelectual-botvex-api',
        number: '08',
        title: 'Propriedade intelectual da Search Link Core e BotVex API',
        paragraphs: [
          'A marca BotVex API, o nome empresarial oficial Search Link Core, seu símbolo geométrico, a interface visual, o código-fonte, a arquitetura de filas, os esquemas de classificação e o desenho dos endpoints da BotVex API pertencem exclusivamente à Search Link Core e seus licenciadores, protegidos pela legislação de propriedade intelectual.',
          'Estes termos não transferem ao usuário qualquer direito sobre nossas marcas, código ou infraestrutura além do uso funcional autorizado enquanto a conta estiver ativa.',
        ],
      },
      {
        id: 'disponibilidade-e-limitacao-de-responsabilidade',
        number: '09',
        title: 'Disponibilidade, Modo Agência e limitação de responsabilidade',
        paragraphs: [
          'A BotVex API é fornecida "no estado em que se encontra" e "conforme disponibilidade". Embora operada com filas resilientes, caches em memória, failover multi-provedor e armazenamento redundante, a execução depende de provedores externos especializados (Supabase, Cloudflare, Render, Google Gemini, Groq e OpenRouter) e da disponibilidade das URLs externas informadas pelo usuário.',
          'Ao conectar seu próprio servidor no Modo Agência (Conecte seu servidor), a operação, segurança, verificação de assinatura e tratamento de dados nesse servidor externo permanecem sob sua exclusiva responsabilidade. Também atendemos solicitações verificadas de remoção DMCA ou exclusão imediata de domínios.',
          'Na máxima extensão permitida em lei, a Search Link Core e a BotVex API não se responsabilizam por danos indiretos, lucros cessantes, falhas em servidores externos, bloqueios impostos por sites de terceiros ou decisões comerciais baseadas em respostas geradas por IA, ficando eventual responsabilidade direta limitada aos valores pagos pelo usuário nos últimos três (3) meses anteriores ao evento (zero no plano gratuito ou visitante).',
        ],
      },
      {
        id: 'suspensao-e-atualizacoes',
        number: '10',
        title: 'Suspensão, exclusão definitiva de contas e atualizações destes termos',
        paragraphs: [
          'Você pode encerrar o uso da BotVex API, desativar serviços públicos ou rotacionar credenciais a qualquer momento diretamente em sua conta autenticada. A Search Link Core e a BotVex API reservam-se o direito pleno e incondicional de suspender, bloquear e excluir definitivamente qualquer conta, endereço IP, serviço, API Key e arquivo armazenado que viole estes Termos e condições, infrinja as Políticas de conteúdo ou ameace a segurança da plataforma e direitos de terceiros.',
          'Em especial, aplicamos tolerância zero a denúncias verificadas de uso não autorizado de imagens (direitos autorais) e falsidade ideológica ou falsificação de rostos (incluindo relatos recebidos em report@botvexapi.com). Toda conta denunciada com evidência verificada entra imediatamente em etapa de revisão; confirmada a falsificação ou infração grave, não haverá apelação nem possibilidade de reativação, resultando na exclusão definitiva da conta. Todas as decisões de revisão, reativação e bloqueio definitivo também são comunicadas formalmente por e-mail transacional para o endereço cadastrado (apelações durante revisão ativa exclusivamente em appeals@botvexapi.com).',
          'Estes Termos e condições podem ser atualizados periodicamente para refletir evoluções técnicas, ajustes de cotas ou exigências legais. A versão em vigor estará indicada pela data ao final deste documento, e o uso contínuo após atualizações representa concordância com as novas condições.',
        ],
      },
    ],
    footerNote:
      'BotVex API (Search Link Core) · Termos e condições. Aplicam-se em conjunto com nossas Políticas de privacidade e uso, Políticas de conteúdo, Políticas de cookies, Propriedade intelectual, limites e responsabilidade, Modo Agência e Responsabilidade e propriedade no Modo Agência.',
  },
};
