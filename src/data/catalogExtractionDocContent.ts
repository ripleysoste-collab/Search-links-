import type { SupportedLocale } from '../lib/i18n';
import type { PrivacyPolicyDocument } from './privacyPolicyContent';

export const CATALOG_EXTRACTION_DOC_CONTENT: Record<
  SupportedLocale,
  PrivacyPolicyDocument
> = {
  es: {
    documentTitle: 'Extracción de catálogo',
    documentCategory:
      'Guía oficial sobre el extractor principal desde almacenamiento y la opción secundaria de pegar URL',
    effectiveLabel: 'Última actualización',
    effectiveDate: '5 de diciembre de 2026',
    versionLabel: 'Versión',
    version: '1.0',
    appliesToLabel: 'Ámbito',
    appliesTo:
      'Almacenamiento (opción principal), Pegar URL (opción secundaria), /catalogo y Sistema de continuidad',
    backLabel: 'Cerrar',
    tocHeading: 'Contenido del documento',
    mobileTocToggleLabel: 'Índice de secciones',
    leadSummary:
      'Esta documentación explica la arquitectura y el criterio oficial de ingesta en Search Link: subir imágenes directamente desde tu almacenamiento es siempre nuestro extractor principal por su precisión milimétrica, mientras que pegar una URL es una opción secundaria muy potente, útil e interesante para importar o probar catálogos públicos sin reemplazar la prioridad del almacenamiento.',
    sections: [
      {
        id: 'almacenamiento-primera-opcion',
        number: '01',
        title: 'Por qué subir desde tu almacenamiento es la primera opción',
        paragraphs: [
          'En Search Link, el método principal y recomendado para construir cualquier servicio es cargar las fotografías directamente desde el almacenamiento de tu teléfono o computador mediante el botón de subida situado junto a la barra principal.',
          'Al entregar los archivos originales directamente, el motor trabaja sobre imágenes limpias y exactas de tus productos sin atravesar páginas web de terceros, evitando banners promocionales, logotipos del sitio, botones decorativos o bloqueos automáticos de sitios externos.',
        ],
        bullets: [
          'Precisión milimétrica producto a producto: cada archivo seleccionado corresponde exactamente a un producto real de tu inventario, sin ruido visual ni capturas accidentales de otra sección de la web.',
          'Control total del lote y del orden: decides con exactitud cuántas y cuáles fotografías entran al servicio o se añaden a un catálogo ya existente.',
          'Compresión y optimización directa en WebP: tus archivos locales se optimizan al instante antes de guardarse en la nube, logrando menor peso y máxima nitidez.',
          'Sin topes de rastreo por página: solo aplican los límites totales de imágenes de tu plan, sin depender de cuántos elementos logre exponer el código HTML de una página externa.',
        ],
      },
      {
        id: 'pegar-url-opcion-secundaria',
        number: '02',
        title: 'El sistema de pegar una URL como opción secundaria',
        paragraphs: [
          'Pegar una URL en la barra principal es una herramienta muy interesante y valiosa dentro de Search Link: permite analizar una página o tienda pública, detectar automáticamente candidatos de imagen y previsualizarlos en cuestión de segundos sin descargar archivo por archivo.',
          'Sin embargo, pegar una URL no es la primera opción sino una alternativa complementaria a subir desde almacenamiento. Reconocer esto no disminuye la importancia ni el cuidado técnico del extractor por URL; simplemente deja claro cuál ofrece control absoluto cuando buscas precisión total en producción.',
        ],
        bullets: [
          'Ideal para explorar o acelerar borradores: si ya tienes tus fotos publicadas en una web o quieres probar rápidamente cómo estructura Search Link tu catálogo, pegar la URL ahorra pasos iniciales.',
          'Dependencia de sitios externos: algunas tiendas renderizan imágenes bajo scripts complejos, protecciones anti-bots o enlaces temporales, por lo que una extracción web puede omitir fotos o incluir recursos secundarios de la página.',
          'Límites proporcionales por búsqueda según tu plan: para proteger el rendimiento y evitar que una sola URL absorba todo tu saldo de golpe, cada búsqueda por enlace aplica un tope máximo por lote: hasta 10 imágenes para invitados, 20 en Plan gratuito, 40 en Plan Plus, 60 en Plan Plus+, 100 en Plan Pro y 150 en Plan Pro+.',
          'Aviso directo antes de procesar: después de confirmar derechos sobre las imágenes extraídas por URL, la plataforma te recuerda explícitamente que si lo prefieres puedes detener ese lote y subir tus archivos desde el almacenamiento.',
        ],
      },
      {
        id: 'comparativa-metodos-ingesta',
        number: '03',
        title: 'Comparativa entre Almacenamiento, Pegar URL y /catalogo',
        paragraphs: [
          'Cada puerta de entrada cumple un propósito concreto dentro de la plataforma. La siguiente tabla resume cómo se comportan los tres métodos disponibles para crear o ampliar un servicio:',
        ],
        table: {
          headers: ['Método', 'Rol en la plataforma', 'Precisión y control', 'Límites y flujo previo'],
          rows: [
            {
              category: 'Almacenamiento (archivo local)',
              collectedData: 'Extractor principal (opción #1)',
              processor: 'Precisión milimétrica; cero ruido HTML ni bloqueos externos',
              retention: 'Sin tope por URL; pide confirmación de derechos y destino',
            },
            {
              category: 'Pegar URL (web externa)',
              collectedData: 'Opción secundaria y complementaria',
              processor: 'Muy útil para importar rápido, sujeta al HTML y reglas del sitio destino',
              retention: '10 / 20 / 40 / 60 / 100 / 150 por búsqueda según plan; derechos + continuar + destino',
            },
            {
              category: '/catalogo (Banco público)',
              collectedData: 'Imágenes guardadas de Pexels y Pixabay',
              processor: 'Selección curada previamente por ti dentro del banco público',
              retention: 'Omite autoría propia (ya aceptada en banco público); pide confirmar uso y destino',
            },
          ],
        },
      },
      {
        id: 'confirmacion-derechos-y-continuidad',
        number: '04',
        title: 'Confirmación previa y sistema de continuidad',
        paragraphs: [
          'Antes de comprimir, guardar en la nube y mapear tus productos con inteligencia artificial, Search Link solicita una confirmación rápida en texto justo debajo de la barra principal para garantizar transparencia sobre el origen de las imágenes y el servicio destino.',
        ],
        bullets: [
          'Confirmación de derechos: tanto al elegir imágenes desde tu almacenamiento como al extraer por URL, debes confirmar que son de tu propiedad o cuentas con licencia y permiso de uso. Si usas /catalogo, este paso se omite porque las condiciones del banco público ya fueron aceptadas al guardarlas.',
          'Elegir dónde alojar el lote: si ya tienes al menos un servicio creado en Organización, el sistema te pregunta en texto dónde quieres alojar esas nuevas imágenes: puedes elegir «Nuevo» para crear otro servicio o tocar cualquiera de tus servicios existentes para continuar ampliándolo.',
          'Confirmación final editable: antes de iniciar el proceso en segundo plano, puedes revisar el destino elegido y pulsar «Cambiar», «Cancelar» o «Confirmar».',
          'Continuidad aunque alcances el límite de servicios: si tu plan ya alcanzó su tope de servicios activos pero todavía conservas cupo de imágenes disponible, la opción «Nuevo» se oculta y puedes seguir agregando nuevos productos directamente a cualquiera de tus servicios ya creados.',
        ],
      },
      {
        id: 'relacion-con-otras-documentaciones',
        number: '05',
        title: 'Relación con propiedad intelectual y otras guías',
        paragraphs: [
          'Si deseas reemplazar una fotografía puntual dentro de un servicio ya publicado sin volver a subir un lote completo, consulta nuestra Documentación de ediciones de imágenes.',
          'Las condiciones legales sobre autoría, licencias y uso responsable de URLs externas o archivos propios se rigen por Propiedad intelectual, límites y responsabilidad, Políticas de contenido, Términos y condiciones y Políticas de privacidad y uso. Para conocer los cupos de imágenes y servicios por nivel, revisa la Documentación de suscripciones y la Documentación de tráfico.',
        ],
      },
    ],
    footerNote:
      'Search Link · Documentación oficial sobre extracción desde almacenamiento (opción principal) y pegar URL (opción secundaria).',
  },

  en: {
    documentTitle: 'Catalog Extraction',
    documentCategory:
      'Official guide on storage upload as the primary extractor and pasting a URL as a secondary option',
    effectiveLabel: 'Last updated',
    effectiveDate: 'December 5, 2026',
    versionLabel: 'Version',
    version: '1.0',
    appliesToLabel: 'Scope',
    appliesTo:
      'Storage upload (primary option), Paste URL (secondary option), /catalogo, and Service Continuity',
    backLabel: 'Close',
    tocHeading: 'Document contents',
    mobileTocToggleLabel: 'Section index',
    leadSummary:
      'This documentation explains Search Link’s official ingestion model: uploading images directly from your device storage is always our primary extractor for pinpoint precision, while pasting a URL is a strong, helpful secondary option for quickly importing or testing public catalogs without replacing storage as option number one.',
    sections: [
      {
        id: 'storage-primary-option',
        number: '01',
        title: 'Why uploading from storage is our first option',
        paragraphs: [
          'In Search Link, the primary and recommended way to build any catalog service is to upload images directly from your phone or computer storage using the upload button next to the main input bar.',
          'Because you provide the exact source files directly, the engine works exclusively on clean product images without parsing third-party websites, avoiding promotional banners, site logos, decorative icons, or external anti-bot blocks.',
        ],
        bullets: [
          'Pinpoint accuracy item by item: every selected file corresponds directly to a real product in your catalog, with zero visual clutter from unrelated page sections.',
          'Full control over batch and ordering: you choose the exact products included in a new service or appended to an existing one.',
          'Direct WebP optimization: local images are compressed cleanly before cloud storage, preserving sharp product detail at minimal weight.',
          'No per-page crawl limits: only your plan’s total image quota applies, independent of how external HTML renders.',
        ],
      },
      {
        id: 'paste-url-secondary-option',
        number: '02',
        title: 'Pasting a URL as a secondary option',
        paragraphs: [
          'Pasting a URL into the main bar is a genuinely useful and compelling feature in Search Link: it inspects a public page or storefront, surfaces candidate product photos, and previews them in seconds without manual file downloads.',
          'Even so, pasting a URL is a secondary complement rather than the first option. Clarifying this does not diminish the importance or engineering behind the URL extractor—it simply makes clear which path guarantees absolute precision.',
        ],
        bullets: [
          'Great for quick tests and drafts: if your catalog is already live on a public webpage or you want to preview how Search Link maps products, pasting a URL speeds up discovery.',
          'Subject to external websites: third-party storefronts may rely on complex scripts, hotlink protections, or mixed editorial assets, which can limit or add noise to automatic extraction.',
          'Proportional per-search limits by plan: to prevent a single URL lookup from consuming your whole quota at once, each URL extraction caps candidates at 10 for guests, 20 on Free, 40 on Plus, 60 on Plus+, 100 on Pro, and 150 on Pro+.',
          'Built-in reminder before processing: after confirming image rights on an extracted URL batch, Search Link reminds you that you can stop and upload directly from storage if preferred.',
        ],
      },
      {
        id: 'ingestion-comparison-table',
        number: '03',
        title: 'Comparison: Storage, Paste URL, and /catalogo',
        paragraphs: [
          'Each input path serves a clear purpose. The table below summarizes how all three ways to create or expand a service behave:',
        ],
        table: {
          headers: ['Method', 'Platform role', 'Precision & control', 'Limits & prompt steps'],
          rows: [
            {
              category: 'Storage (local files)',
              collectedData: 'Primary extractor (option #1)',
              processor: 'Pinpoint accuracy; no external HTML noise or blocks',
              retention: 'No URL cap; rights confirmation + destination selection',
            },
            {
              category: 'Paste URL (external web)',
              collectedData: 'Secondary & optional extractor',
              processor: 'Fast discovery, depends on target website HTML & protections',
              retention: '10 / 20 / 40 / 60 / 100 / 150 per search by plan; rights + continue + destination',
            },
            {
              category: '/catalogo (Public bank)',
              collectedData: 'Saved Pexels and Pixabay assets',
              processor: 'Curated directly by you inside the public image bank',
              retention: 'Skips ownership claim (accepted in bank); usage confirm + destination',
            },
          ],
        },
      },
      {
        id: 'rights-and-continuity-system',
        number: '04',
        title: 'Pre-flight confirmation and service continuity',
        paragraphs: [
          'Before compressing, storing, and AI-mapping products in the background, Search Link shows lightweight inline prompts right below the input bar to confirm usage rights and destination.',
        ],
        bullets: [
          'Rights confirmation: both Storage uploads and URL extractions ask you to confirm ownership or valid licensing before processing. Using /catalogo skips that ownership question since public bank terms were already accepted when saving.',
          'Destination selection: whenever you already have at least one service in Organization, you can choose between creating a «New» service or adding the new images into an existing service.',
          'Final editable confirmation: before launching the pipeline, you can review the selected target and pick Change, Cancel, or Confirm.',
          'Continuity at your service limit: if you reached your plan’s active service limit but still have remaining image quota, «New» is hidden and you can keep appending products to your existing services.',
        ],
      },
      {
        id: 'related-documentation-links',
        number: '05',
        title: 'Relation to intellectual property and other guides',
        paragraphs: [
          'To swap a single image inside an already published service without running a new batch, read our Image editing documentation.',
          'All ownership, licensing, and usage responsibilities are governed by Intellectual Property, Limits, and Liability, Content Policies, Terms and Conditions, and Privacy and Usage Policies. For plan quotas and rate limits, check Subscriptions documentation and Traffic documentation.',
        ],
      },
    ],
    footerNote:
      'Search Link · Official documentation on storage upload (primary option) and URL extraction (secondary option).',
  },

  pt: {
    documentTitle: 'Extração de catálogo',
    documentCategory:
      'Guia oficial sobre envio pelo armazenamento como extrator principal e colar URL como opção secundária',
    effectiveLabel: 'Última atualização',
    effectiveDate: '5 de dezembro de 2026',
    versionLabel: 'Versão',
    version: '1.0',
    appliesToLabel: 'Âmbito',
    appliesTo:
      'Armazenamento (opção principal), Colar URL (opção secundária), /catalogo e Continuidade de serviços',
    backLabel: 'Fechar',
    tocHeading: 'Conteúdo do documento',
    mobileTocToggleLabel: 'Índice de seções',
    leadSummary:
      'Esta documentação explica o critério oficial de entrada no Search Link: enviar imagens diretamente do seu armazenamento é sempre o extrator principal pela precisão milimétrica, enquanto colar uma URL é uma opção secundária muito útil e interessante para importar ou testar catálogos públicos sem substituir o armazenamento como primeira escolha.',
    sections: [
      {
        id: 'armazenamento-primeira-opcao',
        number: '01',
        title: 'Por que enviar pelo armazenamento é a primeira opção',
        paragraphs: [
          'No Search Link, o método principal e recomendado para montar qualquer serviço é enviar as fotos diretamente do armazenamento do seu celular ou computador pelo botão de envio ao lado da barra principal.',
          'Ao entregar os arquivos originais diretamente, o motor trabalha apenas em imagens limpas dos seus produtos sem passar por sites de terceiros, evitando banners promocionais, logotipos, ícones decorativos ou bloqueios externos.',
        ],
        bullets: [
          'Precisão milimétrica item por item: cada arquivo selecionado corresponde exatamente a um produto real, sem ruído visual de outras áreas da página.',
          'Controle total do lote e da ordem: você define exatamente quais e quantas fotos entram em um serviço novo ou existente.',
          'Otimização direta em WebP: seus arquivos locais são comprimidos antes do armazenamento em nuvem mantendo máxima nitidez.',
          'Sem limite por página: aplicam-se apenas as cotas totais do seu plano, sem depender do HTML externo.',
        ],
      },
      {
        id: 'colar-url-opcao-secundaria',
        number: '02',
        title: 'Colar uma URL como opção secundária',
        paragraphs: [
          'Colar uma URL na barra principal é um recurso muito bom e interessante dentro do Search Link: analisa uma página ou loja pública, identifica imagens candidatas e gera a prévia em segundos sem precisar baixar arquivo por arquivo.',
          'Ainda assim, colar uma URL não é a primeira opção, e sim uma alternativa complementar ao armazenamento. Isso não reduz a importância do sistema de URL; apenas deixa claro qual caminho entrega controle absoluto.',
        ],
        bullets: [
          'Ótimo para testes rápidos e rascunhos: quando suas fotos já estão publicadas em um site ou você quer validar o mapeamento rapidamente, colar a URL economiza etapas.',
          'Dependência de sites externos: lojas externas podem usar scripts complexos, bloqueios anti-bot ou misturar imagens editoriais que afetam a extração automática.',
          'Limites proporcionais por busca conforme o plano: para evitar que uma única URL consuma toda a sua cota de uma vez, cada busca limita o lote a 10 para visitantes, 20 no Gratuito, 40 no Plus, 60 no Plus+, 100 no Pro e 150 no Pro+.',
          'Aviso claro antes de iniciar: após confirmar direitos sobre as imagens da URL, a plataforma lembra que você pode parar e enviar do armazenamento se preferir.',
        ],
      },
      {
        id: 'comparativo-metodos',
        number: '03',
        title: 'Comparativo: Armazenamento, Colar URL e /catalogo',
        paragraphs: [
          'Cada ponto de entrada tem um papel claro na plataforma. A tabela abaixo resume os três caminhos para criar ou ampliar um serviço:',
        ],
        table: {
          headers: ['Método', 'Papel na plataforma', 'Precisão e controle', 'Limites e etapas prévias'],
          rows: [
            {
              category: 'Armazenamento (arquivo local)',
              collectedData: 'Extrator principal (opção #1)',
              processor: 'Precisão milimétrica; zero ruído HTML ou bloqueios externos',
              retention: 'Sem teto por URL; confirmação de direitos + destino',
            },
            {
              category: 'Colar URL (site externo)',
              collectedData: 'Opção secundária e complementar',
              processor: 'Importação rápida, sujeita ao HTML e regras do site de origem',
              retention: '10 / 20 / 40 / 60 / 100 / 150 por busca conforme plano; direitos + continuar + destino',
            },
            {
              category: '/catalogo (Banco público)',
              collectedData: 'Imagens salvas do Pexels e Pixabay',
              processor: 'Curadoria feita por você dentro do banco público',
              retention: 'Dispensa declaração de autoria própria (aceita no banco); confirmar uso + destino',
            },
          ],
        },
      },
      {
        id: 'confirmacao-e-continuidade',
        number: '04',
        title: 'Confirmação prévia e sistema de continuidade',
        paragraphs: [
          'Antes de comprimir, salvar na nuvem e mapear seus produtos com IA, o Search Link exibe mensagens em texto logo abaixo da barra para confirmar direitos de uso e o serviço de destino.',
        ],
        bullets: [
          'Confirmação de direitos: tanto no armazenamento quanto na URL, você confirma propriedade ou licença de uso. No /catalogo essa etapa é pulada porque os termos do banco público já foram aceitos ao salvar.',
          'Escolha do destino: se já houver ao menos um serviço em Organização, você escolhe em texto entre «Novo» ou qualquer serviço existente para continuar adicionando produtos.',
          'Confirmação final editável: antes de processar, você pode revisar o destino e clicar em «Alterar», «Cancelar» ou «Confirmar».',
          'Continuidade no limite de serviços: ao atingir o máximo de serviços ativos do plano com cota de imagens disponível, «Novo» é ocultado para que você continue adicionando produtos aos serviços existentes.',
        ],
      },
      {
        id: 'relacao-outras-documentacoes',
        number: '05',
        title: 'Relação com propriedade intelectual e outros guias',
        paragraphs: [
          'Para substituir uma única imagem em um serviço já publicado sem reenviar um lote inteiro, consulte a Documentação de edição de imagens.',
          'As regras sobre autoria e uso responsável seguem Propriedade intelectual, limites e responsabilidade, Políticas de conteúdo, Termos e condições e Políticas de privacidade e uso. Para cotas e controle de requisições, veja a Documentação de assinaturas e a Documentação de tráfego.',
        ],
      },
    ],
    footerNote:
      'Search Link · Documentação oficial sobre envio pelo armazenamento (opção principal) e colar URL (opção secundária).',
  },
};
