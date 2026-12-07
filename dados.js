/*
  Dados do hub, como se fosse a versão final.
  Onde ainda não temos a informação, o texto é de exemplo ("Sobrenome", "Nome Sobrenome",
  "Título do produto") e o campo leva provisorio: true. A lista do que falta está no README.

  PESSOAS: autoras, autores e orientação. Foto em imagens/pessoas/<foto>-96.webp e -192.webp;
  sem foto, aparecem as iniciais. A foto de quem orientou aparece só no cartão da seção Orientadores;
  nos cards e na ficha do produto, a orientação vai só com o nome.

  PTTS: um por produto. A ordem aqui não importa: o hub.js ordena pelo título.
  - lombada: título curto para a estante, quando o título é longo
  - acoes: botões da página do produto; url null = ainda sem endereço. Todos abrem em nova aba
  - emAprovacao: true troca os botões pelo selo "Em aprovação" (as acoes ficam guardadas: é só tirar a linha quando aprovar)
  - endereco: o que aparece na ficha; enderecoProvisorio: true põe o selo "Provisório" (todos menos o Guia Paliativo, 06/12)
  - ondeNasceu: guardado só como registro; saiu da ficha da página em 02/12
  - capa: a tela real, em imagens/<capa>-800.webp e -1440.webp (1440x900). Aparece só na página do produto
  - thumb: a arte do trabalho, sem texto, em imagens/thumbs/<thumb>-800.webp, -1440.webp e -quadrada.webp (96x96).
    Aparece nos cards e, quadrada, na miniatura de Orientadores (06/12)
  - cores: fundo, tinta e destaque da identidade de cada produto, tiradas do próprio site. lombada (opcional)
    troca só o fundo do livro na estante, para quando o nome na lombada não alcança 4,5:1 sobre o fundo
*/
window.PESSOAS = {
  andre: { nome: "André de Carvalho", foto: "andre", detalhe: "Médico, CRM-SP 200168" },
  camila: { nome: "Camila Cristina dos Santos" },
  gio: { nome: "Giovanna Justino", foto: "gio" },
  lucas: { nome: "Lucas Tirelli" },
  tati: { nome: "Tatiana da Silva Morais" },
  thais: { nome: "Thais Cristina da Silva", foto: "thais" },

  /* Orientação: foto (quando chegar) só no cartão da seção Orientadores */
  "carla-luppi": { nome: "Carla Gianna Luppi", papel: "Orientadora", bio: null, lattes: null },
  "claudia-fegadolli": { nome: "Claudia Fegadolli", papel: "Orientadora", foto: "claudia", bio: null, lattes: null },
  "fernando-kinker": { nome: "Fernando Sfair Kinker", titulo: "Prof. Dr.", papel: "Orientador", foto: "fernando", bio: null, lattes: null },
  "rosilda-mendes": { nome: "Rosilda Mendes", papel: "Orientadora", bio: null, lattes: null },
  "virginia-junqueira": { nome: "Virginia Junqueira", papel: "Orientadora", bio: null, lattes: null }
};

window.PTTS = [
  {
    id: "andre",
    titulo: "Omulu",
    subtitulo: "Recomendações de rastreamento para adultos sem sintomas na Atenção Primária",
    linha: "Responde às perguntas da consulta e devolve o que rastrear, com método e periodicidade.",
    autoria: "andre",
    orientacao: "carla-luppi",
    formato: "Site",
    paraQuem: "Médicas e médicos em consulta ambulatorial na APS, sem urgência",
    ondeNasceu: "Unidade onde a pesquisa aconteceu",
    acoes: [{ rotulo: "Abrir o Omulu", url: "https://profsaude-andre-omulu.vercel.app", externo: true }],
    endereco: "profsaude-andre-omulu.vercel.app",
    enderecoProvisorio: true,
    capa: "andre",
    thumb: "andre",
    cores: { fundo: "#25282E", tinta: "#F3F4F5", destaque: "#21CCC1" },
    resumo: [
      "O rastreamento em adultos sem sintomas costuma escapar da consulta: são muitas condições, cada uma com critério de idade, sexo e risco próprio. O Omulu organiza essas perguntas numa avaliação só e, conforme as respostas chegam, mostra o que já está indicado.",
      "No fim, a médica ou o médico recebe as recomendações com método e periodicidade, pode imprimir ou copiar para o prontuário. Nada fica salvo: o site não guarda acesso nem resultado, para não vincular dado de paciente."
    ],
    dentro: [
      "Avaliação em sete etapas, com 23 perguntas",
      "Nove condições: hipertensão, diabetes, dislipidemia e risco cardiovascular, obesidade, tabagismo, uso de álcool, câncer de mama, câncer do colo do útero e câncer colorretal",
      "Corpo em 3D que mostra onde cada exame é feito",
      "Lembretes para a UBS, com olhar para a população do território",
      "62 referências bibliográficas cadastradas"
    ]
  },
  {
    id: "camila",
    emAprovacao: true, /* 06/12: quem pesquisou ainda está aprovando; no lugar dos botões, "Em aprovação" */
    /* Texto do kickoff de 05/11 (Camila/Conversas.md), esperando o ok da Camila.
       Grafia do nome pelo logo final (03/12): sem acento e sem vírgula.
       Cores do logo: o azul-oceano do fim do gradiente na moldura, o ciano como destaque. */
    titulo: "Rede Integra Cuidado",
    subtitulo: "Plataforma de governança da rede intersetorial de proteção à criança e ao adolescente",
    linha: "Reúne casos, encaminhamentos e reuniões da comissão num lugar só, e mede como os setores trabalham juntos.",
    autoria: "camila",
    orientacao: "rosilda-mendes",
    formato: "Protótipo de plataforma web e vídeos",
    paraQuem: "Comissão intersetorial e os serviços da rede de proteção: saúde, assistência social, educação, Conselho Tutelar, segurança e Justiça",
    ondeNasceu: "Comissão intersetorial de enfrentamento às violências contra crianças e adolescentes, Hortolândia (SP)",
    acoes: [{ rotulo: "Abrir o site", url: "https://profsaude-camila-rede-integra-cuida.vercel.app", externo: true }],
    endereco: "profsaude-camila-rede-integra-cuida.vercel.app",
    enderecoProvisorio: true,
    capa: "camila",
    thumb: "camila",
    cores: { fundo: "#005580", tinta: "#F7FAFC", destaque: "#00C8E7" },
    resumo: [
      "Quem atende crianças e adolescentes em situação de violência trabalha em sistemas separados: o Conselho Tutelar num, a Atenção Básica em outro, hospitais, UPAs e guarda em outros. No caminho entre eles, os encaminhamentos se perdem, às vezes num grupo de WhatsApp, enquanto o Ministério Público cobra indicadores da rede. A pesquisa acompanhou a comissão intersetorial do município para entender como esses setores se articulam.",
      "A plataforma junta num prontuário único a linha do tempo do caso, o plano intersetorial e os encaminhamentos entre serviços, com três níveis de acesso: público, restrito e sigiloso. Dois instrumentos criados no mestrado, o Índice de Governança Intersetorial (IGI) e o Modelo de Maturidade em Governança Intersetorial (MMGI), medem a articulação por território e na rede inteira e alimentam a pauta das reuniões. Os dados são fictícios: o protótipo mostra o que a rede ganha antes de qualquer integração com dados reais."
    ],
    dentro: [
      "Painel da rede por território, com alertas e gargalos",
      "Caso intersetorial: prontuário único, linha do tempo, plano e encaminhamentos",
      "Três níveis de confidencialidade, com acesso nominal aos casos sigilosos",
      "Índice de Governança Intersetorial (IGI) e Modelo de Maturidade em Governança Intersetorial (MMGI)",
      "Comissão: sala de situação, pauta a partir das evidências, ata e deliberações",
      "Vídeos de visão: alertas, sinais de violência e integração de dados"
    ]
  },
  {
    id: "gio",
    titulo: "Jornada da Dignidade Menstrual",
    lombada: "Dignidade Menstrual",
    subtitulo: "Guia para profissionais de saúde que querem promover a dignidade menstrual na Atenção Primária",
    linha: "Dez paradas, do ciclo menstrual ao trabalho em equipe, num impresso para a UBS e num site com o conteúdo completo.",
    autoria: "gio",
    orientacao: "claudia-fegadolli",
    formato: "Guia impresso e site",
    paraQuem: "Profissionais da APS, de qualquer categoria",
    ondeNasceu: "UBS Mista da região sudeste de São Paulo",
    acoes: [
      { rotulo: "Abrir o guia", url: "https://profsaude-gio-dignidade-menstrual.vercel.app" }
      /* "Baixar o PDF" saiu na publicação (06/12): o PDF de 03/11 (output/pdf/..._v2.pdf) é da identidade antiga,
         o folder de 06/12 (Gio/impresso/saida/) é arquivo de gráfica, e no site da Gio o PDF dá 404.
         Volta quando houver o PDF digital: { rotulo: "Baixar o PDF", url: "arquivos/....pdf", icone: "fa-file-arrow-down", secundario: true } */
    ],
    endereco: "profsaude-gio-dignidade-menstrual.vercel.app",
    enderecoProvisorio: true,
    capa: "gio",
    thumb: "gio",
    /* A paleta roxa do livro, que o site fixou em 28/11 (Gio/site/estilo.css), e o vermelho dos títulos.
       Branco sobre o roxo dá 10,5:1 na lombada */
    cores: { fundo: "#512B7D", tinta: "#FFFFFF", destaque: "#C0323C" },
    resumo: [
      "A menstruação atravessa o cuidado na Atenção Primária mais vezes do que aparece no prontuário: na coleta do citopatológico, na escolha do método contraceptivo, no acompanhamento do Bolsa Família. O guia ajuda a equipe a aproveitar esses encontros para investigar a relação com o ciclo e ir além da queixa.",
      "O impresso cabe em uma folha A4 frente e verso, em papel grosso ou plastificado, para consultar na unidade, onde a internet nem sempre ajuda. Um QR code leva ao site, com o conteúdo completo, as referências e o PDF para baixar."
    ],
    dentro: [
      "Conceitos e ciclo menstrual",
      "Sinais de atenção",
      "Integralidade do cuidado",
      "Hábitos, medicamentos e insumos",
      "Interseccionalidades",
      "Educação em saúde e trabalho colaborativo",
      "O Programa Dignidade Menstrual e como retirar os absorventes"
    ]
  },
  {
    id: "lucas",
    emAprovacao: true, /* 06/12: quem pesquisou ainda está aprovando; no lugar dos botões, "Em aprovação" */
    titulo: "Desprescrição de antidepressivos na APS",
    lombada: "Desprescrição de antidepressivos",
    subtitulo: "Cartilha para a clínica e o ensino na Atenção Primária à Saúde",
    linha: "Da boa prescrição ao passo a passo da retirada, com caso clínico e materiais de apoio.",
    autoria: "lucas",
    orientacao: "claudia-fegadolli",
    formato: "Cartilha digital",
    paraQuem: "Profissionais da APS, na clínica e no ensino",
    ondeNasceu: "Unidade onde a pesquisa aconteceu",
    acoes: [
      { rotulo: "Abrir a cartilha", url: "../Lucas/site/index.html" },
      { rotulo: "Baixar o PDF", url: "../Lucas/site/cartilha-desprescricao-amostra.pdf", icone: "fa-file-arrow-down", secundario: true }
    ],
    capa: "lucas",
    thumb: "lucas",
    /* O vermelho da capa da série e o papel creme (Lucas/site/tokens.css). Creme sobre o vermelho dá 4,49:1,
       um fio abaixo do 4,5:1 do nome na lombada: a lombada desce um tom (4,69:1), a moldura fica no vermelho do site */
    cores: { fundo: "#C12F22", tinta: "#F0E3CF", destaque: "#C12F22", lombada: "#BC2D21" },
    resumo: [
      "A cartilha reúne elementos teóricos, técnicos e práticos para a clínica e o ensino na Atenção Primária. Parte de dois princípios: cada pessoa e cada encontro clínico são singulares, e a técnica não substitui o agir crítico e reflexivo.",
      "O percurso começa pelo contexto, da medicalização da vida às condições de trabalho no SUS, passa pela boa prescrição (a desprescrição começa na prescrição) e chega ao passo a passo da retirada, com plano compartilhado e redução gradual."
    ],
    dentro: [
      "Aviso e princípios norteadores",
      "Panorama geral e contextualização",
      "Boas práticas de prescrição",
      "Como desprescrever",
      "Ensinando desprescrição",
      "Dicas e caso clínico"
    ]
  },
  {
    id: "tati",
    emAprovacao: true, /* 06/12: quem pesquisou ainda está aprovando; no lugar dos botões, "Em aprovação" */
    titulo: "Cuidando de Quem Cuida no SUS",
    lombada: "Cuidando de Quem Cuida",
    subtitulo: "Cinco oficinas para fortalecer o trabalho e a saúde mental na APS e na Estratégia Saúde da Família",
    linha: "Um roteiro de Educação Permanente para a equipe olhar junto para o próprio trabalho.",
    autoria: "tati",
    orientacao: "virginia-junqueira",
    formato: "Cartilha digital que também imprime",
    paraQuem: "Todos os trabalhadores da UBS, de qualquer categoria",
    ondeNasceu: "UBS Amanda I, Hortolândia (SP)",
    acoes: [
      { rotulo: "Abrir a cartilha", url: "../Tati/site/cartilha.html" },
      { rotulo: "Baixar para imprimir", url: "../Tati/site/cartilha-cuidando-de-quem-cuida-amostra.pdf", icone: "fa-file-arrow-down", secundario: true }
    ],
    capa: "tati",
    thumb: "tati",
    /* O bege do papel e o azul da cartilha (Tati/site/estilo.css): cores suaves, como ela pediu */
    cores: { fundo: "#EAD8B0", tinta: "#17335F", destaque: "#1F4F9E" },
    resumo: [
      "O cuidado que a equipe oferece depende também das condições em que ela trabalha. Equipes incompletas, demandas intensas e falta de recursos desgastam; cooperação, reconhecimento e participação nas decisões fortalecem.",
      "A cartilha guia cinco encontros de Educação Permanente em Saúde. Não são palestras prontas nem avaliações individuais: cada oficina tem uma pergunta disparadora, uma atividade coletiva e um resultado prático, e o peso está nas dimensões coletivas e institucionais do trabalho, não no trabalhador sozinho."
    ],
    dentro: [
      "Entender o trabalho em saúde no SUS",
      "Valorizar o trabalho vivo",
      "Reconhecer potenciais de desgaste e de fortalecimento",
      "Construir cogestão, apoio e ação coletiva",
      "Pactuar um plano de ação"
    ],
    dentroTitulo: "As cinco oficinas",
    dentroNumerado: true
  },
  {
    id: "thais",
    /* Nome do trabalho pedido pela Nanda em 06/12, o mesmo título da abertura do site.
       O subtítulo é a frase que vem logo embaixo dele no site (src/routes/Home.tsx) */
    titulo: "Guia de direção clínica para os cuidados paliativos na APS",
    subtitulo: "Nem todo sofrimento precisa esperar a terminalidade para ser cuidado.",
    linha: "Conduz o profissional da triagem ao plano de cuidado, passo a passo.",
    autoria: "thais",
    orientacao: "fernando-kinker",
    formato: "Site com guia interativo",
    paraQuem: "Equipes multiprofissionais da APS",
    ondeNasceu: "UBS da periferia da zona sul de São Paulo",
    acoes: [{ rotulo: "Abrir o guia", url: "https://guiapaliativoaps.com.br", externo: true }],
    endereco: "guiapaliativoaps.com.br",
    capa: "thais",
    thumb: "thais",
    cores: { fundo: "#22392E", tinta: "#ECE6D8", destaque: "#6B8A72" },
    resumo: [
      "A pesquisa ouviu profissionais de uma Unidade Básica de Saúde da periferia da zona sul de São Paulo sobre os desafios do cuidado paliativo na Atenção Primária, e um achado se repetiu quase sem exceção: a formação sobre o tema, quando existiu, foi breve demais.",
      "O guia preenche essa lacuna com instrumentos de identificação precoce, diretrizes ministeriais e orientações práticas, pensados para o cotidiano de quem precisa de um suporte que a formação não ofereceu."
    ],
    dentro: [
      "Guia passo a passo, da triagem ao plano de cuidado",
      "O que são cuidados paliativos e por que cabem na APS",
      "Política Nacional de Cuidados Paliativos",
      "Ferramentas de avaliação: PPS, SPICT-BR, SPIKES, Zarit, ESAS e HOPE"
    ]
  }
];
