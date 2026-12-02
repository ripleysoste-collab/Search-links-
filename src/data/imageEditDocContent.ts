import type { SupportedLocale } from '../lib/i18n';
import type { PrivacyPolicyDocument } from './privacyPolicyContent';

export const IMAGE_EDIT_DOC_CONTENT: Record<SupportedLocale, PrivacyPolicyDocument> = {
  es: {
    documentTitle: 'Documentación de ediciones de imágenes',
    documentCategory:
      'Guía operativa y técnica sobre actualización visual de productos, propiedad intelectual y propagación en milisegundos',
    effectiveLabel: 'Última actualización',
    effectiveDate: '1 de diciembre de 2026',
    versionLabel: 'Versión',
    version: '1.0',
    appliesToLabel: 'Ámbito',
    appliesTo:
      'Edición por servicio · Cuadrícula visual, Almacenamiento y URL, Propiedad intelectual, Search Link Core, Mi tienda y Modo Agencia',
    backLabel: 'Cerrar',
    tocHeading: 'Contenido del documento',
    mobileTocToggleLabel: 'Índice de secciones',
    leadSummary:
      'Esta documentación explica qué es la función de Edición de imágenes dentro de Search Link, para qué sirve, cuál es su propósito dentro de tu catálogo, cómo editar una imagen paso a paso, por qué interactúa de forma directa con la propiedad intelectual y qué ocurre exactamente en los milisegundos posteriores a confirmar una edición.',
    sections: [
      {
        id: 'que-es-y-para-que-sirve',
        number: '01',
        title: 'Qué es la edición de imágenes y para qué sirve',
        paragraphs: [
          'La función de Edición es el espacio visual dedicado dentro de cada servicio de Organización para sustituir de forma individual cualquiera de las fotografías o recursos visuales asociados a tus productos sin tener que eliminar el servicio, recrear tus enlaces ni volver a cargar todo el inventario.',
          'Al entrar en Edición desde el menú de un servicio, la plataforma prescinde de tablas largas o rutas de texto y te presenta únicamente las imágenes reales registradas en ese servicio, organizadas de manera limpia en cuadrícula (hasta 10 por línea en computador y 2 por línea en teléfono), manteniendo siempre intacta la estructura de tus productos.',
          'Sirve para corregir una foto equivocada, renovar la fotografía comercial de un producto existente, cambiar el ángulo o la presentación de un artículo de temporada, o apuntar ese ítem puntual a una nueva imagen alojada en almacenamiento o mediante una URL externa válida.',
        ],
      },
      {
        id: 'proposito-en-tu-catalogo',
        number: '02',
        title: 'Cuál es el propósito de Edición en Search Link',
        paragraphs: [
          'Cuando un catálogo ya está conectado a una tienda, a un asistente de Search Link IA o a un sistema externo mediante Search Link Core, borrar un servicio entero para cambiar una sola fotografía provocaría pérdida de identidad del servicio, interrupciones innecesarias y reconfiguraciones evitables.',
          'El propósito central de Edición es darte precisión quirúrgica sobre cada pieza visual de tu catálogo:',
        ],
        bullets: [
          'Continuidad del servicio: tu API Key, tus límites de Tráfico, tu URL pública y tu historial permanecen intactos mientras actualizas una o varias imágenes puntuales.',
          'Claridad visual inmediata: ves exactamente las imágenes activas del servicio, sin recuadros falsos ni relleno decorativo; si un servicio tiene un producto ves uno, y si tiene decenas los ves ordenados uno tras otro.',
          'Menos fricción operativa: no necesitas reescribir fichas completas ni volver a ejecutar una ingesta masiva cuando lo único que cambió fue el recurso gráfico del producto.',
        ],
      },
      {
        id: 'como-editar-una-imagen',
        number: '03',
        title: 'Cómo editar una imagen paso a paso',
        paragraphs: [
          'El flujo de Edición está diseñado para ejecutarse con rapidez y sin ambigüedades tanto desde escritorio como desde móvil:',
        ],
        bullets: [
          '1. Abre Edición desde tu servicio: entra en Organización, toca el menú de opciones del servicio que quieres actualizar y selecciona «Edición». Cada servicio abre su propia ruta independiente (/edicion/tu-servicio).',
          '2. Toca la imagen que deseas cambiar: en pantalla verás únicamente las imágenes reales del servicio con bordes limpios y redondeados. Al tocar una imagen se despliega un mini menú flotante anclado a ese producto.',
          '3. Elige el origen del reemplazo («Almacenamiento» o «URL»): selecciona «Almacenamiento» si vas a subir un archivo de imagen desde tu dispositivo, o elige «URL» si vas a reemplazar la imagen indicando un enlace directo público y válido.',
          '4. Confirma conscientemente antes de ejecutar: antes de abrir tu almacenamiento o procesar el enlace, el menú muestra un aviso claro justo encima de las opciones preguntándote si estás seguro de editar esa imagen y si eres consciente de lo que causa. Pulsa «Aceptar» (texto azul) para continuar o «Cancelar» (texto rojo) si prefieres abortar sin cambios.',
        ],
      },
      {
        id: 'interaccion-con-propiedad-intelectual',
        number: '04',
        title: 'Por qué interactúa con la propiedad intelectual',
        paragraphs: [
          'Cada vez que sustituyes una imagen —ya sea cargando un archivo desde «Almacenamiento» o vinculando una dirección en «URL»— estás introduciendo un activo visual nuevo dentro de una infraestructura que lo distribuye públicamente hacia tu vitrina de Mi tienda, respuestas de Search Link IA y endpoints de Search Link Core.',
          'Por esa razón, la edición de imágenes no es un gesto meramente cosmético: interactúa de forma directa con las reglas de autoría, titularidad y licencias de uso descritas en Propiedad intelectual, límites y responsabilidad y en nuestras Políticas de contenido.',
        ],
        bullets: [
          'Confirmación previa consciente: el aviso previo («¿Seguro que quieres editar esta imagen y eres consciente de lo que causa?») existe precisamente para recordar que la nueva imagen sustituye a la anterior en vivo y que debes contar con derechos, licencia o autorización legítima sobre el nuevo material.',
          'Responsabilidad sobre enlaces URL externos: cuando reemplazas por URL, Search Link valida y sirve o referencia ese recurso conforme a tu instrucción directa; usar fotografías protegidas de terceros sin permiso, marcas sin autorización o material prohibido puede activar retiradas o restricciones bajo Políticas de contenido.',
          'Sustitución limpia del recurso anterior: si la imagen previa residía en nuestro almacenamiento administrado y es reemplazada por una nueva, la plataforma evita mantener copias huérfanas innecesarias de la imagen sustituida y registra el estado vigente del ítem.',
        ],
      },
      {
        id: 'que-pasa-en-los-milisegundos-siguientes',
        number: '05',
        title: 'Qué pasa en los milisegundos siguientes después de la edición',
        paragraphs: [
          'Una vez que confirmas la edición y entregas el nuevo archivo o la nueva URL, el motor de Search Link ejecuta un intercambio atómico sobre ese único producto, sin detener el servicio y sin afectar a los demás artículos del catálogo. En el transcurso de pocos milisegundos ocurre la siguiente secuencia:',
        ],
        bullets: [
          'Validación inmediata del nuevo recurso (0–40 ms): se verifica que el archivo o la URL corresponda a un formato de imagen soportado, no exceda los límites de seguridad y cumpla las comprobaciones básicas de integridad.',
          'Optimización y registro de almacenamiento o URL (40–180 ms): si elegiste «Almacenamiento», la imagen se normaliza en formato eficiente para web y se aloja con identificador único; si elegiste «URL», se valida y vincula la referencia limpia sin duplicar innecesariamente otros productos.',
          'Actualización atómica del producto y coherencia visual (180–240 ms): el registro del producto dentro del servicio actualiza su puntero visual y refresca sus metadatos asociados para que las búsquedas futuras devuelvan exclusivamente la nueva fotografía.',
          'Propagación hacia Mi tienda, Search Link Core, Search Link IA y Modo Agencia (240–350 ms): cualquier consulta posterior al endpoint del servicio, a la vista de Mi tienda o al asistente Search Link IA refleja de inmediato la imagen nueva. Si el servicio opera conectado bajo Modo Agencia o con servidor propio, se emite la sincronización correspondiente sin apagar tu API.',
          'Retiro del recurso sustituido: cuando la imagen anterior estaba alojada en nuestro almacenamiento administrado y deja de estar referenciada por el producto, queda marcada para depuración limpia para evitar consumo fantasma en tu cuota.',
        ],
        table: {
          headers: ['Ventana aproximada', 'Fase interna', 'Acción ejecutada', 'Efecto visible'],
          rows: [
            {
              category: '0 – 40 ms',
              collectedData: 'Validación de entrada',
              processor: 'Comprobación de MIME, tamaño, URL segura y pertenencia al servicio',
              retention: 'Rechaza archivos dañados antes de tocar el catálogo vivo',
            },
            {
              category: '40 – 180 ms',
              collectedData: 'Ingesta o enlace',
              processor: 'Normalización a WebP en Almacenamiento R2 o registro directo de URL',
              retention: 'Genera la nueva URL limpia y lista para servir',
            },
            {
              category: '180 – 240 ms',
              collectedData: 'Escritura atómica',
              processor: 'Actualización exclusiva del producto editado dentro del servicio',
              retention: 'Los demás productos y la API Key no sufren cortes',
            },
            {
              category: '240 – 350 ms+',
              collectedData: 'Propagación y limpieza',
              processor: 'Disponibilidad en Core API, Mi tienda, Search Link IA y retiro de la copia previa',
              retention: 'Las nuevas respuestas muestran la imagen actualizada al instante',
            },
          ],
        },
      },
      {
        id: 'buenas-practicas-y-enlace-operativo',
        number: '06',
        title: 'Buenas prácticas y relación con el resto de la plataforma',
        paragraphs: [
          'Antes de aceptar una edición, verifica que el nuevo archivo represente fielmente al producto correspondiente dentro del servicio, ya que los motores conversacionales y los clientes conectados consumen la imagen actualizada en su siguiente petición.',
          'Si deseas revisar cómo se contabilizan las peticiones que consultan tus productos actualizados, consulta la Documentación de tráfico. Si quieres profundizar en el régimen de derechos sobre catálogos e imágenes, revisa Propiedad intelectual, límites y responsabilidad y Responsabilidad y propiedad en Modo Agencia.',
        ],
      },
    ],
    footerNote:
      'La función de Edición opera en coordinación directa con Políticas de contenido, Propiedad intelectual, límites y responsabilidad, Modo Agencia y Documentación de tráfico.',
  },
  en: {
    documentTitle: 'Image editing documentation',
    documentCategory:
      'Operational and technical guide on per-product visual updates, intellectual property, and millisecond propagation',
    effectiveLabel: 'Last updated',
    effectiveDate: 'December 1, 2026',
    versionLabel: 'Version',
    version: '1.0',
    appliesToLabel: 'Scope',
    appliesTo:
      'Service Image Editing · Visual Grid, Storage & URL replacement, Intellectual Property, Search Link Core, My Store, and Agency Mode',
    backLabel: 'Close',
    tocHeading: 'Document contents',
    mobileTocToggleLabel: 'Section index',
    leadSummary:
      'This documentation explains what Search Link Image Editing is, what it is used for, its purpose inside your catalog, how to edit an image step by step, why it interacts directly with intellectual property rules, and what happens during the milliseconds immediately following an edit.',
    sections: [
      {
        id: 'what-it-is-and-purpose',
        number: '01',
        title: 'What image editing is and what it is used for',
        paragraphs: [
          'The Edit view is the visual workspace inside each Organization service designed to replace any individual product image without deleting the service, recreating your endpoints, or re-uploading your entire catalog.',
          'When you open Edit from a service menu, the interface omits noisy tables and raw URL lists and shows only the real product images belonging to that service in a clean rounded grid (up to 10 per row on desktop and 2 per row on mobile).',
          'It is used to fix an incorrect product photo, refresh seasonal or updated merchandise photography, improve presentation quality, or point a single item to a newly uploaded file from device storage or a valid external image URL.',
        ],
      },
      {
        id: 'catalog-purpose',
        number: '02',
        title: 'What the purpose is inside your catalog',
        paragraphs: [
          'Once a service is live inside a storefront, a Search Link AI assistant, or an external integration powered by Search Link Core, deleting and recreating an entire service just to fix one photo would break continuity.',
          'The purpose of Edit is to provide surgical precision over every visual asset in your service:',
        ],
        bullets: [
          'Service continuity: your API Key, Traffic limits, public route, and request history remain completely untouched while you update one or more specific photos.',
          'Immediate visual clarity: you see only the active images registered in that service, with zero fake placeholder frames.',
          'Lower operational friction: there is no need to re-run bulk catalog ingestion when only a product image changed.',
        ],
      },
      {
        id: 'how-to-edit-an-image',
        number: '03',
        title: 'How to edit an image step by step',
        paragraphs: [
          'The editing workflow is intentionally minimal and works consistently across desktop and mobile:',
        ],
        bullets: [
          '1. Open Edit for your service: go to Organization, open the action menu on the target service, and choose "Edit". Each service opens on its own independent route (/edicion/your-service).',
          '2. Tap the image you want to replace: select any borderless rounded tile in the visual grid to open its floating mini-menu.',
          '3. Choose the replacement source ("Storage" or "URL"): pick "Storage" to upload a new image file from your device, or "URL" to supply a valid public image address.',
          '4. Confirm consciously before running: before accessing device storage or applying a link, an inline confirmation appears right above the options asking whether you are sure and understand what editing the image causes. Select "Accept" (blue text) to proceed or "Cancel" (red text) to back out safely.',
        ],
      },
      {
        id: 'intellectual-property-interaction',
        number: '04',
        title: 'Why it interacts with intellectual property',
        paragraphs: [
          'Every time you replace a product image—whether by uploading a file from Storage or referencing a URL—you introduce a new visual asset into an infrastructure that distributes it across My Store, Search Link AI responses, and Search Link Core API endpoints.',
          'Because of that live distribution, editing an image directly engages the authorship, licensing, and usage obligations set out in Intellectual Property, Limits, and Liability and our Content Policies.',
        ],
        bullets: [
          'Explicit prior awareness check: the confirmation prompt reminds you that the replacement goes live for that product and that you must hold proper rights, authorization, or a valid license to publish the new image.',
          'External URL responsibility: when replacing via URL, you instruct Search Link which public image address to link or serve; unauthorized third-party brand photos or prohibited imagery remain subject to Content Policies enforcement.',
          'Clean retirement of superseded assets: when a previously managed storage image is replaced, Search Link avoids retaining unnecessary orphaned copies of the old file.',
        ],
      },
      {
        id: 'milliseconds-after-editing',
        number: '05',
        title: 'How an edit works and what happens in the milliseconds afterward',
        paragraphs: [
          'After you confirm an edit and submit the new image or URL, Search Link runs an atomic single-item swap with zero service downtime and zero impact on untouched products. Within a few hundred milliseconds, the following pipeline executes:',
        ],
        bullets: [
          'Input validation (0–40 ms): verifies image format, file boundaries or URL safety, and ownership within the target service.',
          'Optimization & storage/URL binding (40–180 ms): files uploaded via Storage are normalized into web-optimized WebP and stored under a fresh asset key; URL replacements validate and register the clean link.',
          'Atomic product update (180–240 ms): updates the visual pointer on that specific product record while keeping your service API Key and sibling products untouched.',
          'Live propagation across Core API, My Store, Search Link AI & Agency Mode (240–350 ms+): subsequent endpoint queries, storefront renders, and connected Agency Mode sync hooks immediately serve the new visual.',
          'Cleanup of the replaced asset: if the prior asset lived in managed storage and is no longer referenced, it is queued for clean disposal.',
        ],
        table: {
          headers: ['Approx. window', 'Internal stage', 'Executed action', 'Visible effect'],
          rows: [
            {
              category: '0 – 40 ms',
              collectedData: 'Input validation',
              processor: 'Checks MIME type, byte limit, safe URL structure, and service ownership',
              retention: 'Rejects invalid assets before touching the live catalog',
            },
            {
              category: '40 – 180 ms',
              collectedData: 'Ingest or bind',
              processor: 'Optimizes Storage uploads to WebP in R2 or validates URL target',
              retention: 'Produces the clean serving URL ready for delivery',
            },
            {
              category: '180 – 240 ms',
              collectedData: 'Atomic record write',
              processor: 'Updates only the targeted product image reference inside the service',
              retention: 'Zero downtime for sibling products or active API Keys',
            },
            {
              category: '240 – 350 ms+',
              collectedData: 'Propagation & cleanup',
              processor: 'Serves new asset across Core API, My Store, AI Search & retires old copy',
              retention: 'Next client request immediately receives the new image',
            },
          ],
        },
      },
      {
        id: 'best-practices-and-links',
        number: '06',
        title: 'Best practices and related documentation',
        paragraphs: [
          'Before confirming an edit, verify that the new photograph accurately matches the underlying product name and details inside that service so Search Link AI and API consumers always receive consistent visual context.',
          'To review how live requests consuming your updated catalog are metered and protected, see Traffic documentation. For full legal terms governing catalog media ownership, read Intellectual Property, Limits, and Liability and Agency Mode Liability and Intellectual Property.',
        ],
      },
    ],
    footerNote:
      'Image Editing works alongside Content Policies, Intellectual Property, Limits, and Liability, Agency Mode, and Traffic documentation.',
  },
  pt: {
    documentTitle: 'Documentação de edição de imagens',
    documentCategory:
      'Guia operacional e técnico sobre atualização visual de produtos, propriedade intelectual e propagação em milissegundos',
    effectiveLabel: 'Última atualização',
    effectiveDate: '1 de dezembro de 2026',
    versionLabel: 'Versão',
    version: '1.0',
    appliesToLabel: 'Escopo',
    appliesTo:
      'Edição por serviço · Grade visual, Armazenamento e URL, Propriedade intelectual, Search Link Core, Minha loja e Modo Agência',
    backLabel: 'Fechar',
    tocHeading: 'Conteúdo do documento',
    mobileTocToggleLabel: 'Índice de seções',
    leadSummary:
      'Esta documentação explica o que é a edição de imagens no Search Link, para que serve, qual é o seu propósito no seu catálogo, como editar uma imagem passo a passo, por que interage diretamente com a propriedade intelectual e o que acontece nos milissegundos seguintes após confirmar uma edição.',
    sections: [
      {
        id: 'o-que-e-e-para-que-serve',
        number: '01',
        title: 'O que é a edição de imagens e para que serve',
        paragraphs: [
          'A função de Edição é o espaço visual dedicado dentro de cada serviço em Organização para substituir individualmente qualquer imagem de produto sem excluir o serviço, recriar endpoints ou reenviar todo o catálogo.',
          'Ao abrir Edição no menu de um serviço, a interface dispensa listas longas e mostra apenas as imagens reais registradas naquele serviço em uma grade limpa com cantos arredondados (até 10 por linha no computador e 2 por linha no celular).',
          'Ela serve para corrigir uma foto errada, renovar fotografias sazonais de um produto existente, melhorar a apresentação comercial ou apontar um item específico para um arquivo do seu armazenamento ou uma URL pública válida.',
        ],
      },
      {
        id: 'proposito-no-catalogo',
        number: '02',
        title: 'Qual é o propósito no seu catálogo',
        paragraphs: [
          'Quando um catálogo já está conectado a uma loja, ao Search Link IA ou a uma integração via Search Link Core, apagar todo o serviço para trocar uma única foto quebraria a continuidade operacional.',
          'O propósito da Edição é oferecer precisão cirúrgica sobre cada ativo visual do serviço:',
        ],
        bullets: [
          'Continuidade do serviço: sua API Key, seus limites de Tráfego, sua URL pública e seu histórico permanecem intactos.',
          'Clareza visual imediata: você enxerga apenas os produtos reais do serviço, sem quadros falsos nem preenchimentos decorativos.',
          'Menos atrito operacional: não é necessário refazer uma ingestão em massa quando apenas a imagem de um item mudou.',
        ],
      },
      {
        id: 'como-editar-uma-imagem',
        number: '03',
        title: 'Como editar uma imagem passo a passo',
        paragraphs: [
          'O fluxo de edição foi desenhado para funcionar de modo simples e consistente no computador e no celular:',
        ],
        bullets: [
          '1. Abra Edição no seu serviço: acesse Organização, abra o menu do serviço desejado e escolha «Edição». Cada serviço possui rota própria (/edicion/seu-servico).',
          '2. Toque na imagem que deseja alterar: ao tocar em qualquer imagem da grade limpa, abre-se um mini menu flutuante ancorado ao item.',
          '3. Escolha a origem («Armazenamento» ou «URL»): selecione «Armazenamento» para enviar uma foto do dispositivo ou «URL» para informar um endereço público válido.',
          '4. Confirme conscientemente antes de executar: acima das opções aparece um aviso perguntando se você tem certeza de editar a imagem e está ciente do que isso causa. Toque em «Aceitar» (texto azul) para prosseguir ou em «Cancelar» (texto vermelho) para desistir sem alterações.',
        ],
      },
      {
        id: 'interacao-com-propriedade-intelectual',
        number: '04',
        title: 'Por que interage com a propriedade intelectual',
        paragraphs: [
          'Toda vez que você substitui uma imagem — enviando um arquivo via Armazenamento ou vinculando uma URL — você insere um novo ativo visual em uma infraestrutura que o distribui na Minha loja, nas respostas do Search Link IA e nos endpoints do Search Link Core.',
          'Por esse motivo, editar uma imagem envolve diretamente as regras de autoria, titularidade e licenciamento descritas em Propriedade intelectual, limites e responsabilidade e em nossas Políticas de conteúdo.',
        ],
        bullets: [
          'Confirmação prévia consciente: o aviso antes da execução reforça que a nova foto entra em produção e que você precisa deter direitos ou autorização legítima para utilizá-la.',
          'Responsabilidade por URLs externas: ao substituir via URL, você indica qual endereço público o Search Link deve vincular, permanecendo sujeito às Políticas de conteúdo.',
          'Remoção limpa da mídia anterior: quando uma imagem antiga em armazenamento gerenciado é substituída, o arquivo obsoleto é descartado sem acúmulo desnecessário.',
        ],
      },
      {
        id: 'milissegundos-apos-a-edicao',
        number: '05',
        title: 'Como uma imagem é editada e o que acontece nos milissegundos seguintes',
        paragraphs: [
          'Assim que você confirma a edição e envia o novo arquivo ou URL, o motor do Search Link executa uma troca atômica exclusiva para aquele produto, sem tirar o serviço do ar e sem afetar os outros itens. Em poucos milissegundos ocorre a seguinte sequência:',
        ],
        bullets: [
          'Validação imediata (0–40 ms): verifica formato de imagem, limites de tamanho ou segurança da URL e vínculo com o serviço.',
          'Otimização e registro em Armazenamento ou URL (40–180 ms): arquivos de Armazenamento são otimizados em WebP e gravados com chave única; substituições por URL validam e registram o link limpo.',
          'Atualização atômica do item (180–240 ms): apenas o registro do produto editado é atualizado, preservando API Key e demais itens intactos.',
          'Propagação para Core API, Minha loja, Search Link IA e Modo Agência (240–350 ms+): consultas seguintes já retornam a nova imagem e notificam integrações conectadas em tempo real.',
          'Limpeza do ativo substituído: se a imagem anterior estava em armazenamento gerenciado e não possui mais referências, ela entra na fila de descarte limpo.',
        ],
        table: {
          headers: ['Janela aproximada', 'Etapa interna', 'Ação executada', 'Efeito visível'],
          rows: [
            {
              category: '0 – 40 ms',
              collectedData: 'Validação de entrada',
              processor: 'Checagem de MIME, tamanho, URL segura e permissão do serviço',
              retention: 'Bloqueia arquivos inválidos antes de alterar o catálogo vivo',
            },
            {
              category: '40 – 180 ms',
              collectedData: 'Ingestão ou vínculo',
              processor: 'Conversão WebP no R2 para Armazenamento ou validação direta de URL',
              retention: 'Gera a URL limpa pronta para entrega',
            },
            {
              category: '180 – 240 ms',
              collectedData: 'Gravação atômica',
              processor: 'Atualiza somente a referência visual do produto selecionado',
              retention: 'Sem interrupção para outros itens ou para a API Key',
            },
            {
              category: '240 – 350 ms+',
              collectedData: 'Propagação e limpeza',
              processor: 'Disponibiliza na Core API, Minha loja, Search Link IA e remove cópia antiga',
              retention: 'As próximas requisições já exibem a nova imagem',
            },
          ],
        },
      },
      {
        id: 'boas-praticas-e-links',
        number: '06',
        title: 'Boas práticas e documentação relacionada',
        paragraphs: [
          'Antes de aceitar uma edição, confira se a nova imagem corresponde exatamente ao produto selecionado no serviço para manter coerência nas buscas e nos atendimentos automáticos.',
          'Para entender como o consumo do catálogo atualizado é monitorado e protegido, consulte a Documentação de tráfego. Para regras completas sobre direitos autorais e responsabilidade, leia Propriedade intelectual, limites e responsabilidade e Responsabilidade e propriedade no Modo Agência.',
        ],
      },
    ],
    footerNote:
      'A função de Edição atua em conjunto com Políticas de conteúdo, Propriedade intelectual, limites e responsabilidade, Modo Agência e Documentação de tráfego.',
  },
};
