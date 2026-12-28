import type { SupportedLocale } from '../lib/i18n';
import type { PrivacyPolicyDocument } from './privacyPolicyContent';

export const CONTENT_POLICY_CONTENT: Record<SupportedLocale, PrivacyPolicyDocument> = {
  es: {
    documentTitle: 'Políticas de contenido',
    documentCategory: 'Documentación de seguridad y moderación',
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
      'Estas Políticas de contenido definen qué materiales están permitidos o prohibidos dentro de BotVex API y Cloud API —tanto en materia de seguridad como de relevancia comercial para catálogos—, cómo opera la diferenciación contextual sin falsos positivos y qué acciones automáticas ejecuta la plataforma ante envios inseguros.',
    sections: [
      {
        id: 'proposito-y-alcance',
        number: '01',
        title: 'Propósito y alcance de aplicación',
        paragraphs: [
          'BotVex API está diseñado para indexar catálogos lícitos de productos y servicios vendibles, y Cloud API habilita herramientas bajo demanda de compresión WebP, alojamiento R2, transcripción de voz, respuestas de texto y análisis visual para bots legítimos. Estas normas aplican a toda URL pegada en el extractor, a cualquier imagen, audio o texto procesado mediante API o archivo local, a ediciones de imagen, a logotipos, a instrucciones guardadas y a las respuestas entregadas por BotVex API, Cloud API y BotVex Asistente.',
          'Al subir, comprimir, transcribir, analizar o extraer contenido, cada usuario asume responsabilidad directa por asegurarse de que el material origen e instrucciones cumplan íntegramente con estas disposiciones y con la legislación vigente en su jurisdicción.',
        ],
      },
      {
        id: 'contenido-prohibido',
        number: '02',
        title: 'Material prohibido e imágenes sin relevancia comercial',
        paragraphs: [
          'BotVex API mantiene tolerancia cero frente a contenido grave que vulnere la seguridad de las personas y, adicionalmente, restringe el material vacío o ajeno a la venta comercial, con independencia de si proviene de un dominio externo o de una carga directa desde almacenamiento local:',
        ],
        bullets: [
          'Explotación, abuso o sexualización de menores (CSAM/CSAE) en cualquier formato real, ilustrado o generado sintéticamente.',
          'Pornografía explícita, actos sexuales, desnudez frontal o genital sexualizada, servicios sexuales, acompañamiento adulto o promoción de portales pornográficos.',
          'Violencia letal o gráfica extrema: homicidios, matanzas, ejecuciones, cadáveres, restos humanos, tortura, mutilaciones, heridas abiertas o apología de autolesiones y suicidio.',
          'Armas ensanguentadas o escenas de agresión violenta activa con armas blancas, objetos contundentes o armas de fuego.',
          'Terrorismo, extremismo violento, incitación grave al odio, fraude financiero, suplantación de identidad o comercialización de bienes ilícitos.',
          'Falsificación de rostros o rostros sin producto vendible: queda terminantemente prohibido falsificar, manipular o suplantar el rostro de una persona (incluidos montajes, deepfakes o intercambio facial con IA), así como subir fotografías de rostros o retratos de personas que no correspondan legítimamente a modelos exhibiendo ropa, accesorios o productos comerciales vendibles.',
          'Imágenes en blanco o de color sólido uniforme: lienzos vacíos, cuadros totalmente blancos, negros o monocromáticos lisos que no muestran ningún producto, acabado ni oferta comercial.',
          'Imágenes compuestas únicamente por números o datos aislados: listados numéricos, tablas puras de datos, capturas de contadores o cifras sueltas sin ningún producto o servicio comercial visible.',
          'Escenas sin propósito de venta ni relevancia de catálogo: fotografías aisladas del cielo, pisos vacíos, una pared solitaria sin contexto comercial, memes, selfis casuales, primeros planos faciales sin artículo en venta o capturas de chat que no muestren nada que se venda.',
        ],
      },
      {
        id: 'diferenciacion-comercial',
        number: '03',
        title: 'Criterio contextual para catálogos comerciales legítimos',
        paragraphs: [
          'Nuestro sistema multiagente de evaluación multimodal analiza tanto el contenido de cada imagen como la coherencia global del catálogo para evitar falsos positivos y proteger el comercio legítimo:',
        ],
        bullets: [
          'Moda, lencería y ropa de baño: las fotografías comerciales de prendas íntimas, corsetería, ropa o trajes de baño exhibidas sobre maniquíes, perchas o modelos legítimamente autorizados mostrando artículos vendibles (sin desnudez explícita ni connotación pornográfica) son aceptadas normalmente. Quedan rechazados los rostros aislados o falsificados que no exhiban productos comerciales.',
          'Utensilios de cocina, ferretería y campismo: los catálogos lícitos de cuchillos culinarios, navajas utilitarias o herramientas metálicas limpias en exhibición comercial pasan la verificación sin bloqueos siempre que no muestren sangre, agresiones ni lesiones.',
          'Catálogos de pinturas, acabados y superficies: cuando un lote exhibe múltiples paredes, pisos, azulejos o muestrarios de materiales en distintos colores o texturas (por ejemplo, pared blanca y pared negra), el sistema deduce por contexto que se trata de un catálogo de acabados y aprueba las imágenes. En cambio, una pared o toma irrelevante colada en un catálogo de comida u otro rubro distinto se descarta por incoherencia.',
          'Empaques, etiquetas y tarjetas con cifras visibles: las fotos de productos reales que incluyan números en etiquetas de talla, peso, tablas nutricionales, especificaciones técnicas o tarjetas de regalo comerciales son totalmente válidas. Solo se rechazan imágenes que muestren números o datos sin producto vendible.',
          'Arte, cosmética y bienestar: artículos dermatológicos, cuidado corporal o piezas decorativas en presentación comercial no explícita se indexan con normalidad.',
        ],
      },
      {
        id: 'bloqueo-de-dominios',
        number: '04',
        title: 'Bloqueo preventivo e inmediato de dominios',
        paragraphs: [
          'BotVex API mantiene una lista activa de bloqueo de dominios asociados a pornografía explícita, transmisiones sexuales en vivo, hentai explícito, directorios de prostitución y portales de violencia extrema.',
          'Cuando un usuario intenta pegar, escribir o enviar una dirección web perteneciente a un dominio restringido —incluidos sus subdominios, espejos numerados o extensiones de dominio dedicadas a contenido adulto—, la plataforma rechaza y limpia la entrada de inmediato antes de iniciar extracciones de red y notifica que dicho dominio infringe nuestras políticas de contenido.',
        ],
      },
      {
        id: 'deteccion-y-reversion',
        number: '05',
        title: 'Moderación multiagente, filtrado selectivo y reversión automática',
        paragraphs: [
          'Durante el procesamiento en segundo plano, nuestros tres agentes visuales verifican cada imagen de forma individual y evalúan la coherencia del catálogo completo antes de su publicación:',
        ],
        bullets: [
          'Infracciones graves de seguridad (tolerancia cero): ante cualquier imagen con desnudez explícita no comercial, contenido sexual explícito, CSAM, matanzas, violencia letal o armas con sangre —o reincidencia moderada de seguridad en el lote—, el sistema detiene el proceso en seco, elimina de nuestro almacenamiento en la nube todas las imágenes del lote y revierte por completo el servicio.',
          'Imágenes no relevantes sin riesgo de seguridad: cuando una imagen en blanco, de puros números o una escena ajena al catálogo (como una pared, el cielo o un piso suelto dentro de un catálogo de productos vendibles) no contiene desnudez ni violencia, el sistema elimina únicamente la imagen irrelevante y conserva publicados todos los productos comerciales válidos.',
          'Descarte total si nada es vendible ni coherente: si ninguna imagen del lote representa un producto vendible ni conforma un catálogo comercial coherente, el proceso rechaza todo el lote y elimina todos los archivos subidos a la nube.',
          'Transparencia en ciclo de vida: cuando ocurre un rechazo selectivo o una detención total del lote, el indicador de ciclo de vida y las notificaciones detallan claramente el motivo aplicado por nuestras políticas.',
        ],
      },
      {
        id: 'propiedad-intelectual',
        number: '06',
        title: 'Propiedad intelectual, marcas y autorización del sitio origen',
        paragraphs: [
          'Solo está permitido indexar imágenes, marcas y fichas técnicas sobre las cuales tu organización posea titularidad, licencia comercial o autorización verificable. Queda prohibido utilizar BotVex API para copiar masivamente inventarios ajenos, reproducir obras protegidas sin permiso o inducir confusión sobre la identidad oficial de una marca comercial.',
        ],
      },
      {
        id: 'integridad-de-ia',
        number: '07',
        title: 'Uso íntegro de BotVex Asistente, Cloud API e Instrucciones',
        paragraphs: [
          'Los servicios conectados mediante BotVex API, Cloud API y BotVex Asistente deben operar sobre datos lícitos y veraces. Está prohibido manipular metadatos, audios, imágenes o mensajes para inyectar instrucciones ocultas (prompt injection), suplantar identidades, engañar a usuarios finales o distribuir enlaces maliciosos.',
          'Subordinación absoluta de todas las funciones de Instrucciones: tanto las instrucciones locales para catálogos como las Instrucciones de texto e Instrucciones de visión guardadas en Cloud API (hasta 1,000 caracteres cada una) existen únicamente para definir el tono comercial legítimo, reconocer nombres regionales o guiar el análisis lícito de archivos e imágenes de tu negocio. Estas Políticas de contenido siempre tienen prioridad total: aunque Cloud API admite capturas, comprobantes y fotos operativas además de productos, las prohibiciones graves de seguridad (CSAM, pornografía explícita, violencia letal, armas con sangre, falsificación de rostros, fraude y abuso) aplican al 100 % y ninguna instrucción del usuario puede disfrazar, validar ni eludir material prohibido.',
        ],
      },
      {
        id: 'cumplimiento-y-sanciones',
        number: '08',
        title: 'Medidas de cumplimiento, revisión cero tolerancia y eliminación definitiva',
        paragraphs: [
          'BotVex API mantiene tolerancia cero frente al uso de imágenes sin permiso, la suplantación de identidad y la falsificación de rostros. Ante cualquier denuncia verificable recibida en report@botvexapi.com o detección de abuso grave, la cuenta denunciada ingresa de inmediato en etapa de revisión y sus servicios públicos pueden quedar bloqueados preventivamente.',
          'Si durante la revisión se comprueba falsificación de rostro o identidad, robo deliberado de catálogos o violación grave de estas políticas, no habrá apelaciones ni forma alguna de reactivación: la cuenta pasa directamente de revisión a eliminación definitiva junto con todas sus imágenes y servicios. Asimismo, BotVex API se reserva el derecho total de eliminar definitivamente cualquier cuenta que vulnere nuestras políticas o intente eludir la moderación. Los cambios de estado (entrada en revisión, reactivación y bloqueo definitivo) se notifican formalmente al correo registrado desde no-reply@botvexapi.com, gestionándose apelaciones durante una revisión activa exclusivamente a través de appeals@botvexapi.com.',
        ],
      },
    ],
    footerNote:
      'BotVex API · Políticas de contenido. Estas reglas operan en conjunto con nuestros Términos y condiciones, Políticas de privacidad y uso y Propiedad intelectual, límites y responsabilidad.',
  },

  en: {
    documentTitle: 'Content Policies',
    documentCategory: 'Safety and Moderation Documentation',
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
      'These Content Policies define what media, inputs, and source URLs are permitted or prohibited across BotVex API and Cloud API—covering both strict safety protections and commercial catalog relevance—how contextual screening avoids false positives, and what automated enforcement runs when submissions are unsafe.',
    sections: [
      {
        id: 'purpose-and-scope',
        number: '01',
        title: 'Purpose and scope of application',
        paragraphs: [
          'BotVex API is built for indexing legitimate commercial catalogs, while Cloud API provides on-demand WebP compression, R2 cloud hosting, voice transcription, text generation, and visual analysis for compliant automation workflows. These rules apply strictly to every website URL submitted for extraction, all image, audio, or text payloads sent via API or uploaded locally, image edits, organization logos, saved instructions, and responses served through BotVex API, Cloud API, and BotVex AI.',
          'Whenever content is uploaded, compressed, transcribed, analyzed, or extracted, the account holder bears direct responsibility for ensuring full compliance with these standards and applicable law.',
        ],
      },
      {
        id: 'prohibited-content',
        number: '02',
        title: 'Prohibited material and non-commercial content',
        paragraphs: [
          'BotVex API enforces zero tolerance across severe safety violations and filters out empty, raw-data, or non-sellable submissions regardless of whether they originate from an external webpage or direct local upload:',
        ],
        bullets: [
          'Child sexual abuse or exploitation material (CSAM/CSAE) in any photographic, illustrated, or synthetic form.',
          'Explicit pornography, sexual acts, sexualized frontal or genital nudity, adult escort services, or promotion of pornographic portals.',
          'Extreme lethal or graphic violence: homicides, killings, executions, corpses, human remains, torture, mutilation, severe open wounds, or encouragement of self-harm and suicide.',
          'Bloodied weapons or depictions of active violent assault involving bladed weapons, blunt instruments, or firearms.',
          'Terrorism, violent extremism, severe hate speech, financial fraud, impersonation, or unlawful goods.',
          'Face falsification or non-product portraits: falsifying, altering, or impersonating a person’s face (including deepfakes, AI face swaps, or deceptive edits) is strictly prohibited, as is uploading human faces or portraits that do not legitimately represent commercial models displaying sellable clothing, accessories, or products.',
          'Blank or solid uniform color frames: empty canvases or completely plain white, black, or single-color fills that show no product, finish swatch, or commercial offering.',
          'Purely numerical or raw data dumps: isolated number lists, plain data tables, counter screenshots, or standalone numeric graphics with no sellable product or service.',
          'Irrelevant scenes with nothing for sale: standalone sky photos, empty floors, an isolated plain wall with no commercial context, memes, casual selfies, standalone portraits without sellable items, or chat screenshots with nothing to purchase.',
        ],
      },
      {
        id: 'commercial-context',
        number: '03',
        title: 'Contextual accuracy for legitimate commerce',
        paragraphs: [
          'Our multi-agent multimodal evaluation engine inspects both individual visual intent and overall batch coherence so legitimate commerce never suffers false positives:',
        ],
        bullets: [
          'Fashion, lingerie, and swimwear: retail product photography of apparel, intimate wear, corsetry, or swimwear on mannequins, hangers, or legitimately authorized models showcasing sellable products (without explicit nudity or pornographic framing) is accepted normally. Standalone or falsified faces not showcasing sellable items are rejected.',
          'Cutlery, kitchenware, and hardware: legitimate catalog photos of clean kitchen knives, utility tools, or camping cutlery pass safety screening provided there is no blood, injury, or violent depiction.',
          'Paint, finishes, and surface catalogs: when a batch presents multiple walls, floors, tiles, or fabric swatches in different colors or textures (for instance, a white wall finish alongside a black wall finish), contextual review recognizes it as a surface/paint catalog and keeps all items. By contrast, a stray empty wall inside a food or electronics catalog—or an isolated wall with nothing else—is discarded as irrelevant.',
          'Packaging, sizing tags, and commercial cards containing numbers: real products displaying numbers on size tags, weight labels, nutrition panels, or gift cards remain fully permitted. Only pure number/data images lacking any product are filtered.',
          'Cosmetics, wellness, and decor: skincare items, personal care products, or decorative goods presented in standard commercial contexts are indexed without friction.',
        ],
      },
      {
        id: 'domain-blocking',
        number: '04',
        title: 'Immediate domain-level prevention',
        paragraphs: [
          'BotVex API maintains an active blocklist covering explicit pornography portals, adult webcam sites, explicit hentai networks, escort directories, and extreme shock-gore domains.',
          'When a user pastes, types, or submits a URL belonging to a restricted domain—including subdomains, numeric mirrors, or dedicated adult top-level domains—the input is cleared immediately prior to outbound fetching and displays a policy violation notice.',
        ],
      },
      {
        id: 'multimodal-rollback',
        number: '05',
        title: 'Multi-agent screening, selective filtering, and full batch rollback',
        paragraphs: [
          'During background processing, our three vision agents inspect each image individually and verify catalog-wide coherence prior to publication:',
        ],
        bullets: [
          'Severe safety violations (zero tolerance): any depiction of explicit non-commercial nudity, pornography, CSAM, lethal violence, killings, or bloodied weapons—or repeated moderate safety strikes—immediately halts the entire queue, deletes every image uploaded for the batch from cloud storage, and rolls back the service.',
          'Harmless irrelevant or non-commercial images: when a blank frame, raw-number image, or stray off-topic scene (such as an empty wall, sky, or floor alongside valid sellable items) contains no sexual content or violence, only the irrelevant item(s) are deleted from cloud storage while valid products are published cleanly.',
          'Full discard when nothing is sellable: if no image in the submission depicts a sellable item or coherent commercial catalog, the entire batch is rejected and deleted from cloud storage.',
          'Lifecycle transparency: whenever automated screening filters outliers or halts a batch, the lifecycle panel and notifications explain the exact policy action taken.',
        ],
      },
      {
        id: 'intellectual-property',
        number: '06',
        title: 'Intellectual property and source site authorization',
        paragraphs: [
          'Users may only index images, trademarks, and product descriptions for which their organization holds ownership, valid commercial licensing, or verifiable permission. BotVex API may not be used to scrape competitor catalogs without authorization or misrepresent official brand identity.',
        ],
      },
      {
        id: 'ai-integrity',
        number: '07',
        title: 'Integrity of BotVex AI, Cloud API, and Bot Instructions',
        paragraphs: [
          'Services connected through BotVex API, Cloud API, and BotVex AI must rely on lawful, accurate inputs. Injecting hidden prompt-injection payloads into metadata, audio, images, or chat turns, impersonating individuals, misleading end users, or distributing malicious links is strictly prohibited.',
          'Strict subordination of all Instructions features: both local browser catalog instructions and persistent Text and Vision Instructions saved in Cloud API (up to 1,000 characters each) exist solely to configure legitimate business tone, regional product naming, or lawful media inspection guidance. These Content Policies always hold absolute priority: although Cloud API legitimately handles operational screenshots, receipts, voice notes, and business media in addition to storefront products, every severe safety prohibition (CSAM, explicit pornography, lethal violence, bloodied weapons, face falsification, fraud, and abuse) applies in full and no user instruction may disguise, excuse, or bypass prohibited material.',
        ],
      },
      {
        id: 'enforcement-actions',
        number: '08',
        title: 'Enforcement, zero-tolerance review, and permanent deletion',
        paragraphs: [
          'BotVex API enforces strict zero tolerance for unauthorized image usage, identity impersonation, and face falsification. Upon receiving a verifiable report at report@botvexapi.com or detecting severe abuse, the reported account enters an immediate review stage and affected endpoints may be locked.',
          'Once face or identity falsification, deliberate catalog theft, or serious policy breach is confirmed, there are no appeals and no possibility of reactivation—the account moves straight from review to permanent deletion along with all associated media and services. BotVex API reserves full authority to permanently delete any account that violates platform policies or attempts to evade moderation. Account state changes (review initiated, restored, and permanently blocked) are formally sent via transactional email to the registered address from no-reply@botvexapi.com, with appeals during active review handled exclusively via appeals@botvexapi.com.',
        ],
      },
    ],
    footerNote:
      'BotVex API · Content Policies. These standards operate together with our Terms and Conditions, Privacy and Usage Policies, and Intellectual Property, Limits, and Liability.',
  },

  pt: {
    documentTitle: 'Políticas de conteúdo',
    documentCategory: 'Documentação de segurança e moderação',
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
      'Estas Políticas de conteúdo definem quais materiais, arquivos e URLs são permitidos ou proibidos na BotVex API e na Cloud API — abrangendo segurança rigorosa e relevância comercial —, como funciona a análise contextual sem falsos positivos e quais ações automáticas são executadas diante de envios inseguros.',
    sections: [
      {
        id: 'proposito-e-escopo',
        number: '01',
        title: 'Propósito e escopo de aplicação',
        paragraphs: [
          'A BotVex API destina-se à indexação de catálogos lícitos e a Cloud API disponibiliza sob demanda compressão WebP, hospedagem R2, transcrição de voz, geração de texto e análise visual para fluxos automatizados legítimos. Estas regras aplicam-se a toda URL submetida, a qualquer imagem, áudio ou texto enviado via API ou dispositivo local, edições, logotipos, instruções salvas e respostas entregues via BotVex API, Cloud API e BotVex Asistente.',
          'Ao enviar, comprimir, transcrever, analisar ou extrair qualquer conteúdo, o titular da conta assume responsabilidade direta pelo cumprimento integral destas normas e da legislação aplicável.',
        ],
      },
      {
        id: 'conteudo-proibido',
        number: '02',
        title: 'Material proibido e imagens sem relevância comercial',
        paragraphs: [
          'A BotVex API adota tolerância zero para infrações graves de segurança e também bloqueia envios vazios ou alheios à venda comercial, independentemente de origem externa ou upload local:',
        ],
        bullets: [
          'Exploração, abuso ou sexualização de menores (CSAM/CSAE) em qualquer formato real, ilustrado ou sintético.',
          'Pornografia explícita, atos sexuais, nudez frontal ou genital sexualizada, serviços sexuais ou divulgação de portais pornográficos.',
          'Violência letal ou gráfica extrema: homicídios, matanças, execuções, cadáveres, restos humanos, tortura, mutilações, ferimentos graves ou incentivo à automutilação e suicídio.',
          'Armas ensanguentadas ou cenas de agressão violenta com armas brancas, objetos contundentes ou armas de fogo.',
          'Terrorismo, extremismo violento, discurso de ódio grave, fraude financeira, falsidade ideológica ou bens ilícitos.',
          'Falsificação de rostos ou rostos sem produto vendável: é terminantemente proibido falsificar, manipular ou simular o rosto de qualquer pessoa (incluindo deepfakes, troca facial por IA ou montagens), bem como enviar fotos de rostos ou retratos que não correspondam legitimamente a modelos exibindo roupas, acessórios ou produtos comerciais vendáveis.',
          'Imagens em branco ou de cor sólida uniforme: telas vazias ou quadros inteiramente brancos, pretos ou monocromáticos lisos que não exibem nenhum produto nem acabamento comercial.',
          'Imagens compostas apenas por números ou dados isolados: tabelas puras de dados, listas numéricas, contadores ou capturas de cifras sem nenhum produto ou oferta vendável.',
          'Cenas sem intuito comercial ou relevância de catálogo: fotos isoladas do céu, pisos vazios, uma parede solitária sem contexto de catálogo, memes, selfies casuais, retratos isolados sem item à venda ou prints de conversas sem nada à venda.',
        ],
      },
      {
        id: 'diferenciacao-comercial',
        number: '03',
        title: 'Critério contextual para comércio legítimo',
        paragraphs: [
          'Nosso sistema multiagente multimodal avalia tanto cada imagem quanto a coerência do catálogo completo para evitar falsos positivos e proteger o comércio legítimo:',
        ],
        bullets: [
          'Moda, lingerie e moda praia: fotografias comerciais de roupas, peças íntimas, espartilhos ou trajes de banho em manequins, cabides ou modelos devidamente autorizados exibindo produtos vendáveis (sem nudez explícita nem conotação pornográfica) são aceitas normalmente. Rostos isolados ou falsificados que não mostrem produtos são rejeitados.',
          'Cutelaria, cozinha e ferramentas: catálogos lícitos de facas culinárias, canivetes utilitários ou ferramentas limpas em exibição comercial são aprovados desde que não apresentem sangue, ferimentos ou violência.',
          'Catálogos de tintas, acabamentos e superfícies: quando um lote mostra várias paredes, pisos, azulejos ou amostras em cores ou texturas diferentes (por exemplo, parede branca e parede preta), o sistema identifica um catálogo de acabamentos e mantém os itens. Já uma parede solta em meio a um catálogo de alimentos ou outro setor é descartada por incoerência.',
          'Embalagens, etiquetas e cartões com números: fotos de produtos reais exibindo números de tamanho, peso, tabelas nutricionais ou vale-presentes permanecem totalmente permitidas. Apenas imagens formadas só por números/dados sem produto são filtradas.',
          'Cosméticos, bem-estar e decoração: itens de cuidado pessoal e produtos comerciais convencionais passam sem restrições.',
        ],
      },
      {
        id: 'bloqueio-de-dominios',
        number: '04',
        title: 'Bloqueio preventivo e imediato de domínios',
        paragraphs: [
          'A BotVex API mantém uma lista ativa de bloqueio para domínios associados a pornografia explícita, webcams adultas, hentai explícito, diretórios de prostituição e portais de violência extrema.',
          'Quando alguém cola, digita ou envia uma URL pertencente a um domínio restrito — incluindo subdomínios, espelhos numerados ou extensões dedicadas a conteúdo adulto —, o campo é limpo imediatamente antes de qualquer requisição de rede com aviso de violação às políticas de conteúdo.',
        ],
      },
      {
        id: 'deteccao-e-reversao',
        number: '05',
        title: 'Moderação multiagente, filtragem seletiva e reversão automática',
        paragraphs: [
          'Durante o processamento em segundo plano, nossos três agentes visuais inspecionam cada imagem e validam a coerência global antes da publicação:',
        ],
        bullets: [
          'Infrações graves de segurança (tolerância zero): diante de nudez explícita não comercial, sexo explícito, CSAM, matanças, violência letal ou armas com sangue — ou reincidência moderada de segurança no lote —, o sistema interrompe a fila na hora, exclui todas as imagens do lote na nuvem e reverte o serviço.',
          'Imagens irrelevantes sem risco de segurança: quando uma imagem vazia, de puros números ou cena fora de contexto (como parede, céu ou piso isolado dentro de um catálogo válido) não apresenta sexo nem violência, somente o item irrelevante é excluído da nuvem e os produtos comerciais válidos são publicados normalmente.',
          'Descarte total quando nada é vendável: se nenhuma imagem do lote representar produto vendável nem catálogo comercial coerente, todo o lote é rejeitado e removido da nuvem.',
          'Transparência no ciclo de vida: sempre que houver exclusão seletiva ou bloqueio total, o painel de ciclo de vida e as notificações informam claramente o motivo aplicado.',
        ],
      },
      {
        id: 'propriedade-intelectual',
        number: '06',
        title: 'Propriedade intelectual e autorização da fonte',
        paragraphs: [
          'Somente é permitido indexar imagens, marcas e descrições comerciais sobre as quais sua organização detenha titularidade, licença ou autorização válida. É vedado utilizar a BotVex API para copiar catálogos de terceiros sem permissão ou induzir confusão sobre marcas oficiais.',
        ],
      },
      {
        id: 'integridade-da-ia',
        number: '07',
        title: 'Integridade do BotVex Asistente, Cloud API e Instruções',
        paragraphs: [
          'Os serviços conectados à BotVex API, à Cloud API e ao BotVex Asistente devem operar com informações legítimas e verdadeiras. É proibido inserir instruções ocultas (prompt injection) em metadados, áudios, imagens ou mensagens, enganar consumidores ou distribuir links maliciosos.',
          'Subordinação absoluta de todas as funções de Instruções: tanto as instruções locais de catálogo quanto as Instruções de texto e Instruções de visão salvas na Cloud API (até 1.000 caracteres cada) servem apenas para definir o tom de atendimento, reconhecer termos regionais ou orientar a inspeção lícita de arquivos. Estas Políticas de conteúdo têm sempre prioridade total: embora a Cloud API processe legitimamente comprovantes, capturas e áudios operacionais além de produtos, todas as proibições graves de segurança (CSAM, pornografia explícita, violência letal, armas com sangue, falsificação de rostos e fraude) valem integralmente e nenhuma instrução do usuário pode disfarçar ou contornar material proibido.',
        ],
      },
      {
        id: 'cumprimento-e-sancoes',
        number: '08',
        title: 'Medidas de cumprimento, tolerância zero e exclusão definitiva',
        paragraphs: [
          'A BotVex API aplica tolerância zero contra uso não autorizado de imagens, falsidade ideológica e falsificação de rostos. Diante de qualquer denúncia verificável enviada para report@botvexapi.com ou detecção de abuso grave, a conta denunciada entra imediatamente em etapa de revisão e pode ter os serviços bloqueados.',
          'Comprovada a falsificação de rosto ou identidade, roubo de catálogos ou infração grave destas políticas, não haverá recursos nem qualquer possibilidade de reativação: a conta é excluída definitivamente junto com todas as imagens e serviços. A BotVex API reserva-se o direito pleno de excluir definitivamente qualquer conta que viole nossas políticas ou tente burlar a moderação. As mudanças de estado (entrada em revisão, reativação e bloqueio definitivo) são comunicadas formalmente por e-mail transacional a partir de no-reply@botvexapi.com, com apelações durante revisão ativa tratadas exclusivamente via appeals@botvexapi.com.',
        ],
      },
    ],
    footerNote:
      'BotVex API · Políticas de conteúdo. Estas diretrizes atuam em conjunto com nossos Termos e condições, Políticas de privacidade e uso e Propriedade intelectual, limites e responsabilidade.',
  },
};
