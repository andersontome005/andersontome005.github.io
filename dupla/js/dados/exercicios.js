// Biblioteca de exercícios.
// Cada linha: id, nome, padrão, equipamentos necessários, nível (1 a 3),
// músculos principais, músculos auxiliares, tipo de carga, articulações a poupar, dicas, extras.
//
// "poupar" é um critério de seleção do app, não uma contraindicação médica:
// quem marca aquela articulação no perfil não recebe o exercício no plano automático.

export const MUSCULOS = {
  peito: 'Peito', costas: 'Costas', ombros: 'Ombros', biceps: 'Bíceps', triceps: 'Tríceps',
  quadriceps: 'Quadríceps', posterior: 'Posterior de coxa', gluteos: 'Glúteos',
  panturrilhas: 'Panturrilhas', abdomen: 'Abdômen',
};

export const PADROES = {
  agachar: 'Agachar', dobradica: 'Dobrar o quadril', gluteo: 'Glúteo', extensora: 'Extensão de joelho',
  flexora: 'Flexão de joelho', adutor: 'Adutores', panturrilha: 'Panturrilha',
  empurrar_h: 'Empurrar à frente', peito_iso: 'Peito isolado', empurrar_v: 'Empurrar acima da cabeça',
  ombro_lat: 'Ombro lateral', ombro_post: 'Ombro posterior',
  puxar_v: 'Puxar de cima', puxar_h: 'Remar', biceps: 'Bíceps', triceps: 'Tríceps',
  core: 'Abdômen e tronco', cardio: 'Cardio',
};

export const EQUIPAMENTOS = {
  maquinas: 'Máquinas', polia: 'Polia e puxador', barra: 'Barra e anilhas', halteres: 'Halteres',
  banco: 'Banco', smith: 'Smith', barra_fixa: 'Barra fixa ou paralelas', elastico: 'Elásticos',
  ergometro: 'Esteira, bike ou elíptico',
};

export const LOCAIS = {
  completa: { nome: 'Academia completa', equip: ['maquinas', 'polia', 'barra', 'halteres', 'banco', 'smith', 'barra_fixa', 'elastico', 'ergometro'] },
  predio: { nome: 'Academia de prédio', equip: ['polia', 'halteres', 'banco', 'elastico', 'ergometro'] },
  casa: { nome: 'Em casa', equip: ['halteres', 'elastico'] },
};

export const ARTICULACOES = {
  joelho: 'Joelho', lombar: 'Lombar', ombro: 'Ombro', punho: 'Punho ou cotovelo', quadril: 'Quadril', cervical: 'Pescoço',
};

// Rótulo e menor aumento de carga por tipo
export const CARGAS = {
  barra: { rotulo: 'kg no total, com a barra', inc: 2, usaKg: true },
  halter: { rotulo: 'kg em cada halter', inc: 1, usaKg: true },
  halter1: { rotulo: 'kg do halter', inc: 1, usaKg: true },
  maquina: { rotulo: 'kg na máquina', inc: 5, usaKg: true },
  polia: { rotulo: 'kg na polia', inc: 2.5, usaKg: true },
  corpo: { rotulo: 'kg extras (0 é só o corpo)', inc: 1, usaKg: true },
  elastico: { rotulo: 'nível do elástico', inc: 1, usaKg: true, unidade: 'nível' },
  tempo: { rotulo: 'kg extras (0 é só o corpo)', inc: 1, usaKg: true, unidadeReps: 's' },
  cardio: { rotulo: 'intensidade', inc: 1, usaKg: false, unidadeReps: 'min' },
};

const L = [
  // ───────── Agachar
  ['agachamento_livre', 'Agachamento livre com barra', 'agachar', ['barra'], 3, ['quadriceps', 'gluteos'], ['posterior', 'abdomen'], 'barra', ['joelho', 'lombar', 'quadril'],
    ['Desça com o peito aberto e os joelhos na direção dos pés', 'Mantenha o pé inteiro no chão até o fim'], { inc: 4, principal: true }],
  ['agachamento_smith', 'Agachamento no Smith', 'agachar', ['smith'], 2, ['quadriceps', 'gluteos'], ['posterior'], 'barra', ['joelho', 'lombar', 'quadril'],
    ['Pés um pouco à frente da barra', 'Desça até onde a lombar continua neutra'], { inc: 4, principal: true }],
  ['hack', 'Agachamento no hack', 'agachar', ['maquinas'], 2, ['quadriceps'], ['gluteos'], 'maquina', ['joelho', 'quadril'],
    ['Costas e quadril apoiados o tempo todo', 'Controle a descida em 2 a 3 segundos'], { principal: true }],
  ['leg_press_45', 'Leg press 45°', 'agachar', ['maquinas'], 1, ['quadriceps', 'gluteos'], ['posterior'], 'maquina', ['quadril'],
    ['O quadril não sai do encosto no fim da descida', 'Suba sem travar os joelhos'], { inc: 10, principal: true }],
  ['leg_press_horizontal', 'Leg press horizontal', 'agachar', ['maquinas'], 1, ['quadriceps', 'gluteos'], ['posterior'], 'maquina', [],
    ['Ajuste o banco para começar sem dor no joelho', 'Empurre com o pé inteiro'], { principal: true }],
  ['agachamento_goblet', 'Agachamento goblet com halter', 'agachar', ['halteres'], 1, ['quadriceps', 'gluteos'], ['abdomen'], 'halter1', ['joelho'],
    ['Segure o halter junto ao peito', 'Cotovelos passam por dentro dos joelhos'], { principal: true }],
  ['agachamento_sumo', 'Agachamento sumô com halter', 'agachar', ['halteres'], 1, ['quadriceps', 'gluteos'], ['posterior'], 'halter1', ['joelho', 'quadril'],
    ['Pés abertos e pontas levemente para fora', 'Desça na vertical, sem inclinar o tronco']],
  ['agachamento_bulgaro', 'Agachamento búlgaro com halteres', 'agachar', ['halteres', 'banco'], 2, ['quadriceps', 'gluteos'], ['posterior'], 'halter', ['joelho', 'quadril'],
    ['O pé de trás só apoia, a força vem da perna da frente', 'Comece pelo lado mais fraco'], { uni: true }],
  ['afundo', 'Afundo com halteres', 'agachar', ['halteres'], 2, ['quadriceps', 'gluteos'], ['posterior'], 'halter', ['joelho'],
    ['Passo largo o bastante para o calcanhar da frente não subir', 'Desça na vertical'], { uni: true }],
  ['passada', 'Passada caminhando com halteres', 'agachar', ['halteres'], 2, ['quadriceps', 'gluteos'], ['posterior'], 'halter', ['joelho', 'quadril'],
    ['Conte as repetições por perna', 'Tronco firme, sem balançar os halteres'], { uni: true }],
  ['subida_banco', 'Subida no banco com halteres', 'agachar', ['halteres', 'banco'], 1, ['quadriceps', 'gluteos'], ['posterior'], 'halter', ['joelho'],
    ['Suba empurrando com a perna de cima', 'Desça devagar, sem impulso'], { uni: true }],
  ['agachamento_corpo', 'Agachamento com peso do corpo', 'agachar', [], 1, ['quadriceps', 'gluteos'], [], 'corpo', ['joelho'],
    ['Braços à frente ajudam no equilíbrio', 'Faça uma pausa de 1 segundo embaixo']],
  ['agachamento_caixa', 'Sentar e levantar do banco', 'agachar', [], 1, ['quadriceps', 'gluteos'], [], 'corpo', [],
    ['Encoste no banco sem soltar o peso', 'Escolha uma altura que não doa'], { inc: 2 }],

  // ───────── Extensão de joelho
  ['cadeira_extensora', 'Cadeira extensora', 'extensora', ['maquinas'], 1, ['quadriceps'], [], 'maquina', [],
    ['Alinhe o joelho com o eixo da máquina', 'Segure 1 segundo com a perna estendida']],
  ['extensora_unilateral', 'Cadeira extensora unilateral', 'extensora', ['maquinas'], 1, ['quadriceps'], [], 'maquina', [],
    ['Comece pelo lado mais fraco', 'Iguale as repetições dos dois lados'], { uni: true, inc: 2.5 }],
  ['isometria_parede', 'Agachamento isométrico na parede', 'extensora', [], 1, ['quadriceps'], [], 'tempo', [],
    ['Costas inteiras na parede', 'Suba um pouco se o joelho incomodar']],

  // ───────── Dobrar o quadril
  ['terra_romeno', 'Levantamento terra romeno com barra', 'dobradica', ['barra'], 2, ['posterior', 'gluteos'], ['costas'], 'barra', ['lombar'],
    ['Leve o quadril para trás com a barra rente às pernas', 'Pare quando sentir o alongamento atrás da coxa'], { inc: 4, principal: true }],
  ['stiff_halteres', 'Stiff com halteres', 'dobradica', ['halteres'], 2, ['posterior', 'gluteos'], ['costas'], 'halter', ['lombar'],
    ['Joelhos levemente flexionados e fixos', 'Coluna neutra do começo ao fim'], { inc: 2, principal: true }],
  ['levantamento_terra', 'Levantamento terra', 'dobradica', ['barra'], 3, ['posterior', 'gluteos'], ['costas', 'quadriceps'], 'barra', ['lombar', 'quadril'],
    ['Empurre o chão antes de estender o quadril', 'A barra sobe encostada nas pernas'], { inc: 4, principal: true }],
  ['terra_sumo', 'Levantamento terra sumô', 'dobradica', ['barra'], 3, ['gluteos', 'posterior'], ['quadriceps', 'costas'], 'barra', ['lombar', 'quadril'],
    ['Joelhos na direção das pontas dos pés', 'Peito aberto na saída do chão'], { inc: 4, principal: true }],
  ['terra_halter', 'Levantamento terra com halter', 'dobradica', ['halteres'], 1, ['posterior', 'gluteos'], ['quadriceps'], 'halter1', ['lombar'],
    ['Halter entre os pés, costas retas', 'Suba apertando os glúteos'], { inc: 2 }],
  ['stiff_unilateral', 'Stiff unilateral com halter', 'dobradica', ['halteres'], 2, ['posterior', 'gluteos'], [], 'halter1', ['lombar', 'quadril'],
    ['Apoie a mão livre se precisar de equilíbrio', 'Quadril de frente para o chão'], { uni: true }],
  ['hiperextensao', 'Extensão de quadril no banco 45°', 'dobradica', ['maquinas'], 1, ['gluteos', 'posterior'], ['costas'], 'corpo', ['cervical'],
    ['Apoio abaixo do osso do quadril', 'Suba só até alinhar o corpo'], { inc: 2.5 }],
  ['pull_through', 'Extensão de quadril na polia', 'dobradica', ['polia'], 1, ['gluteos', 'posterior'], [], 'polia', [],
    ['De costas para a polia, corda entre as pernas', 'O movimento é do quadril, não dos braços']],
  ['quadril_elastico', 'Extensão de quadril com elástico', 'dobradica', ['elastico'], 1, ['gluteos', 'posterior'], [], 'elastico', [],
    ['Elástico na dobra do quadril, preso atrás', 'Termine com os glúteos contraídos']],

  // ───────── Flexão de joelho
  ['mesa_flexora', 'Mesa flexora', 'flexora', ['maquinas'], 1, ['posterior'], [], 'maquina', ['cervical'],
    ['Quadril colado na mesa', 'Volte devagar, em 2 a 3 segundos']],
  ['cadeira_flexora', 'Cadeira flexora', 'flexora', ['maquinas'], 1, ['posterior'], [], 'maquina', [],
    ['Trave bem o apoio sobre as coxas', 'Incline o tronco à frente para alongar mais']],
  ['flexora_em_pe', 'Flexora em pé unilateral', 'flexora', ['maquinas'], 1, ['posterior'], [], 'maquina', [],
    ['Joelhos lado a lado', 'Não deixe o quadril girar'], { uni: true, inc: 2.5 }],
  ['flexora_polia', 'Flexão de joelho na polia', 'flexora', ['polia'], 1, ['posterior'], [], 'polia', [],
    ['Caneleira presa na polia baixa', 'Coxa parada, só o joelho se move'], { uni: true }],
  ['flexora_deslizante', 'Flexão de joelhos deslizando no chão', 'flexora', [], 2, ['posterior', 'gluteos'], [], 'corpo', [],
    ['Calcanhares sobre um pano em piso liso', 'Quadril alto do começo ao fim']],
  ['flexora_elastico', 'Flexão de joelho com elástico', 'flexora', ['elastico'], 1, ['posterior'], [], 'elastico', [],
    ['Prenda o elástico no tornozelo', 'Controle a volta']],

  // ───────── Glúteo
  ['elevacao_pelvica_barra', 'Elevação pélvica com barra', 'gluteo', ['barra', 'banco'], 2, ['gluteos'], ['posterior'], 'barra', ['lombar'],
    ['Queixo baixo e costelas fechadas', 'Segure 1 segundo no topo'], { inc: 4, principal: true }],
  ['elevacao_pelvica_maquina', 'Elevação pélvica na máquina', 'gluteo', ['maquinas'], 1, ['gluteos'], ['posterior'], 'maquina', [],
    ['Pés na largura do quadril', 'Suba até alinhar tronco e coxas'], { principal: true }],
  ['elevacao_pelvica_halter', 'Elevação pélvica com halter', 'gluteo', ['halteres', 'banco'], 1, ['gluteos'], ['posterior'], 'halter1', [],
    ['Halter apoiado na dobra do quadril', 'Empurre pelos calcanhares'], { inc: 2, principal: true }],
  ['ponte_gluteo', 'Ponte de glúteo no chão', 'gluteo', [], 1, ['gluteos'], ['posterior'], 'corpo', [],
    ['Joelhos a cerca de 90° no topo', 'Segure 2 segundos em cima'], { inc: 2 }],
  ['ponte_unilateral', 'Ponte de glúteo com uma perna', 'gluteo', [], 2, ['gluteos'], ['posterior'], 'corpo', [],
    ['Quadril nivelado, sem cair para o lado', 'Conte por perna'], { uni: true }],
  ['coice_polia', 'Coice de glúteo na polia', 'gluteo', ['polia'], 1, ['gluteos'], [], 'polia', [],
    ['Abdômen firme para não arquear a lombar', 'Amplitude curta e controlada'], { uni: true }],
  ['gluteo_maquina', 'Glúteo na máquina', 'gluteo', ['maquinas'], 1, ['gluteos'], ['posterior'], 'maquina', [],
    ['Empurre com o calcanhar', 'Não gire o quadril'], { uni: true }],
  ['cadeira_abdutora', 'Cadeira abdutora', 'gluteo', ['maquinas'], 1, ['gluteos'], [], 'maquina', [],
    ['Tronco levemente à frente', 'Segure 1 segundo aberto']],
  ['abducao_polia', 'Abdução de quadril na polia', 'gluteo', ['polia'], 1, ['gluteos'], [], 'polia', [],
    ['Corpo parado, só a perna se afasta', 'Ponta do pé para a frente'], { uni: true }],
  ['abducao_elastico', 'Passo lateral com elástico', 'gluteo', ['elastico'], 1, ['gluteos'], [], 'elastico', [],
    ['Elástico acima dos joelhos', 'Joelhos não caem para dentro']],
  ['cadeira_adutora', 'Cadeira adutora', 'adutor', ['maquinas'], 1, [], [], 'maquina', ['quadril'],
    ['Comece numa abertura confortável', 'Feche sem bater os apoios'], { foco: 'Adutores' }],

  // ───────── Panturrilha
  ['panturrilha_em_pe', 'Panturrilha em pé na máquina', 'panturrilha', ['maquinas'], 1, ['panturrilhas'], [], 'maquina', [],
    ['Desça até sentir alongar', 'Suba o máximo e segure 1 segundo']],
  ['panturrilha_sentado', 'Panturrilha sentado', 'panturrilha', ['maquinas'], 1, ['panturrilhas'], [], 'maquina', [],
    ['Joelhos a 90°', 'Sem balanço']],
  ['panturrilha_leg', 'Panturrilha no leg press', 'panturrilha', ['maquinas'], 1, ['panturrilhas'], [], 'maquina', [],
    ['Só a ponta dos pés na plataforma', 'Joelhos quase estendidos, sem travar'], { inc: 10 }],
  ['panturrilha_halteres', 'Panturrilha em pé com halteres', 'panturrilha', ['halteres'], 1, ['panturrilhas'], [], 'halter', [],
    ['Use um degrau para ganhar amplitude', 'Pausa embaixo e em cima'], { inc: 2 }],
  ['panturrilha_corpo', 'Panturrilha no degrau com uma perna', 'panturrilha', [], 1, ['panturrilhas'], [], 'corpo', [],
    ['Apoie a mão na parede', 'Amplitude completa'], { uni: true }],

  // ───────── Empurrar à frente
  ['supino_reto_barra', 'Supino reto com barra', 'empurrar_h', ['barra', 'banco'], 2, ['peito'], ['triceps', 'ombros'], 'barra', ['ombro', 'punho'],
    ['Escápulas para trás e para baixo', 'A barra desce na linha do meio do peito'], { principal: true }],
  ['supino_reto_halteres', 'Supino reto com halteres', 'empurrar_h', ['halteres', 'banco'], 1, ['peito'], ['triceps', 'ombros'], 'halter', ['ombro'],
    ['Cotovelos a cerca de 45° do tronco', 'Desça até sentir o peito alongar'], { inc: 2, principal: true }],
  ['supino_inclinado_barra', 'Supino inclinado com barra', 'empurrar_h', ['barra', 'banco'], 2, ['peito'], ['ombros', 'triceps'], 'barra', ['ombro', 'punho'],
    ['Banco entre 30° e 45°', 'A barra desce na parte alta do peito'], { principal: true }],
  ['supino_inclinado_halteres', 'Supino inclinado com halteres', 'empurrar_h', ['halteres', 'banco'], 1, ['peito'], ['ombros', 'triceps'], 'halter', ['ombro'],
    ['Banco a cerca de 30°', 'Punhos alinhados com os cotovelos'], { inc: 2, principal: true }],
  ['supino_maquina', 'Supino na máquina', 'empurrar_h', ['maquinas'], 1, ['peito'], ['triceps', 'ombros'], 'maquina', [],
    ['Pegada na altura do meio do peito', 'Volte até alongar, sem soltar o peso'], { principal: true }],
  ['supino_inclinado_maquina', 'Supino inclinado na máquina', 'empurrar_h', ['maquinas'], 1, ['peito'], ['ombros', 'triceps'], 'maquina', ['ombro'],
    ['Costas apoiadas', 'Empurre sem encolher os ombros'], { principal: true }],
  ['supino_smith', 'Supino reto no Smith', 'empurrar_h', ['smith', 'banco'], 1, ['peito'], ['triceps', 'ombros'], 'barra', ['ombro', 'punho'],
    ['Confira a trava de segurança antes de começar', 'Barra na linha do meio do peito'], { principal: true }],
  ['supino_solo', 'Supino com halteres no chão', 'empurrar_h', ['halteres'], 1, ['peito'], ['triceps'], 'halter', [],
    ['Os braços encostam no chão sem bater', 'Amplitude menor, mais confortável para o ombro'], { inc: 2, principal: true }],
  ['flexao', 'Flexão de braços', 'empurrar_h', [], 2, ['peito'], ['triceps', 'ombros', 'abdomen'], 'corpo', ['ombro', 'punho'],
    ['Corpo reto da cabeça ao calcanhar', 'Mãos um pouco além da largura dos ombros']],
  ['flexao_inclinada', 'Flexão com as mãos no banco', 'empurrar_h', [], 1, ['peito'], ['triceps', 'ombros'], 'corpo', ['punho'],
    ['Quanto mais alto o apoio, mais fácil', 'Leve o peito até a borda']],
  ['supino_elastico', 'Supino em pé com elástico', 'empurrar_h', ['elastico'], 1, ['peito'], ['triceps', 'ombros'], 'elastico', [],
    ['Elástico preso atrás, na altura do peito', 'Um pé à frente para dar base']],
  ['paralelas', 'Mergulho nas paralelas', 'empurrar_h', ['barra_fixa'], 3, ['peito', 'triceps'], ['ombros'], 'corpo', ['ombro', 'punho'],
    ['Tronco inclinado à frente', 'Desça até o braço ficar paralelo ao chão']],

  // ───────── Peito isolado
  ['voador', 'Voador (peck deck)', 'peito_iso', ['maquinas'], 1, ['peito'], [], 'maquina', [],
    ['Cotovelos levemente flexionados', 'Feche apertando o peito por 1 segundo']],
  ['crossover', 'Crossover na polia', 'peito_iso', ['polia'], 1, ['peito'], [], 'polia', [],
    ['Um pé à frente, tronco firme', 'As mãos se encontram à frente do peito']],
  ['crossover_baixo', 'Crossover de baixo para cima', 'peito_iso', ['polia'], 2, ['peito'], ['ombros'], 'polia', ['ombro'],
    ['Mãos sobem até a altura do queixo', 'Sem balançar o tronco']],
  ['crucifixo_halteres', 'Crucifixo com halteres', 'peito_iso', ['halteres', 'banco'], 2, ['peito'], [], 'halter', ['ombro'],
    ['Abra até a linha dos ombros', 'Cargas leves, movimento lento']],
  ['crucifixo_solo', 'Crucifixo com halteres no chão', 'peito_iso', ['halteres'], 1, ['peito'], [], 'halter', [],
    ['Os cotovelos tocam o chão e param', 'Abrace uma bola imaginária na subida']],
  ['crucifixo_elastico', 'Crucifixo em pé com elástico', 'peito_iso', ['elastico'], 1, ['peito'], [], 'elastico', [],
    ['Elástico na altura do peito', 'Volte devagar']],

  // ───────── Empurrar acima da cabeça
  ['desenvolvimento_halteres', 'Desenvolvimento sentado com halteres', 'empurrar_v', ['halteres', 'banco'], 2, ['ombros'], ['triceps'], 'halter', ['ombro', 'cervical'],
    ['Encosto quase na vertical', 'Desça até a altura das orelhas'], { principal: true }],
  ['desenvolvimento_barra', 'Desenvolvimento em pé com barra', 'empurrar_v', ['barra'], 3, ['ombros'], ['triceps', 'abdomen'], 'barra', ['ombro', 'lombar', 'cervical', 'punho'],
    ['Glúteos e abdômen firmes', 'A barra passa rente ao rosto'], { principal: true }],
  ['desenvolvimento_maquina', 'Desenvolvimento na máquina', 'empurrar_v', ['maquinas'], 1, ['ombros'], ['triceps'], 'maquina', ['ombro', 'cervical'],
    ['Pegada na altura dos ombros', 'Costas apoiadas'], { inc: 2.5, principal: true }],
  ['desenvolvimento_smith', 'Desenvolvimento no Smith', 'empurrar_v', ['smith', 'banco'], 2, ['ombros'], ['triceps'], 'barra', ['ombro', 'cervical', 'punho'],
    ['Barra à frente do rosto', 'Desça até o queixo'], { principal: true }],
  ['desenvolvimento_arnold', 'Desenvolvimento Arnold', 'empurrar_v', ['halteres', 'banco'], 3, ['ombros'], ['triceps'], 'halter', ['ombro', 'cervical'],
    ['Gire as mãos ao longo da subida', 'Use menos carga que no desenvolvimento comum']],
  ['landmine', 'Desenvolvimento com barra apoiada no chão', 'empurrar_v', ['barra'], 2, ['ombros'], ['peito', 'triceps'], 'barra', [],
    ['Uma ponta da barra presa no canto', 'Empurre para cima e à frente'], { uni: true }],
  ['desenvolvimento_elastico', 'Desenvolvimento com elástico', 'empurrar_v', ['elastico'], 1, ['ombros'], ['triceps'], 'elastico', ['ombro', 'cervical'],
    ['Pise no elástico com os dois pés', 'Costelas fechadas']],
  ['elevacao_frontal_leve', 'Elevação no plano da escápula com halteres', 'empurrar_v', ['halteres'], 1, ['ombros'], [], 'halter', [],
    ['Braços em V, polegares para cima', 'Pare na altura dos ombros']],

  // ───────── Ombro lateral e posterior
  ['elevacao_lateral', 'Elevação lateral com halteres', 'ombro_lat', ['halteres'], 1, ['ombros'], [], 'halter', [],
    ['Suba até a altura dos ombros', 'Cotovelo puxa o movimento, não a mão']],
  ['elevacao_lateral_polia', 'Elevação lateral na polia', 'ombro_lat', ['polia'], 1, ['ombros'], [], 'polia', [],
    ['Cabo passa atrás ou à frente do corpo', 'Sem impulso'], { uni: true, inc: 1.25 }],
  ['elevacao_lateral_maquina', 'Elevação lateral na máquina', 'ombro_lat', ['maquinas'], 1, ['ombros'], [], 'maquina', [],
    ['Ombros longe das orelhas', 'Segure 1 segundo no topo'], { inc: 2.5 }],
  ['elevacao_lateral_elastico', 'Elevação lateral com elástico', 'ombro_lat', ['elastico'], 1, ['ombros'], [], 'elastico', [],
    ['Pise no elástico', 'Volte devagar']],
  ['crucifixo_inverso_maquina', 'Crucifixo inverso na máquina', 'ombro_post', ['maquinas'], 1, ['ombros'], ['costas'], 'maquina', [],
    ['Peito apoiado', 'Abra sem encolher os ombros'], { inc: 2.5 }],
  ['crucifixo_inverso_halteres', 'Crucifixo inverso com halteres', 'ombro_post', ['halteres'], 1, ['ombros'], ['costas'], 'halter', ['lombar'],
    ['Tronco inclinado e parado', 'Polegares levemente para dentro']],
  ['face_pull', 'Face pull na polia', 'ombro_post', ['polia'], 1, ['ombros'], ['costas'], 'polia', [],
    ['Puxe a corda na direção da testa', 'Termine com os cotovelos altos e abertos']],
  ['abertura_elastico', 'Abertura com elástico', 'ombro_post', ['elastico'], 1, ['ombros'], ['costas'], 'elastico', [],
    ['Braços na altura do peito', 'Junte as escápulas']],

  // ───────── Puxar de cima
  ['puxada_frente', 'Puxada frontal', 'puxar_v', ['polia'], 1, ['costas'], ['biceps'], 'polia', [],
    ['Puxe até a parte alta do peito', 'Comece o movimento pelas escápulas'], { inc: 5, principal: true }],
  ['puxada_neutra', 'Puxada com triângulo', 'puxar_v', ['polia'], 1, ['costas'], ['biceps'], 'polia', [],
    ['Tronco quase na vertical', 'Cotovelos descem junto ao corpo'], { inc: 5, principal: true }],
  ['puxada_supinada', 'Puxada com pegada supinada', 'puxar_v', ['polia'], 1, ['costas'], ['biceps'], 'polia', ['punho'],
    ['Pegada na largura dos ombros', 'Sem jogar o corpo para trás'], { inc: 5, principal: true }],
  ['barra_fixa', 'Barra fixa', 'puxar_v', ['barra_fixa'], 3, ['costas'], ['biceps', 'abdomen'], 'corpo', ['ombro'],
    ['Comece com os braços estendidos', 'Leve o peito na direção da barra'], { principal: true }],
  ['graviton', 'Barra fixa assistida (graviton)', 'puxar_v', ['maquinas'], 1, ['costas'], ['biceps'], 'maquina', ['ombro'],
    ['Aqui a carga é a ajuda: diminuir é evoluir', 'Desça até estender os braços'], { inverso: true }],
  ['pulldown_reto', 'Pulldown com braços estendidos', 'puxar_v', ['polia'], 1, ['costas'], [], 'polia', [],
    ['Braços quase retos do começo ao fim', 'Leve a barra até as coxas']],
  ['puxada_elastico', 'Puxada alta com elástico', 'puxar_v', ['elastico'], 1, ['costas'], ['biceps'], 'elastico', [],
    ['Prenda o elástico no alto', 'Puxe até a altura do peito']],
  ['pullover_halter', 'Pullover com halter', 'puxar_v', ['halteres'], 2, ['costas'], ['peito'], 'halter1', ['ombro'],
    ['Quadril baixo e costelas fechadas', 'Vá até onde o ombro permitir']],

  // ───────── Remar
  ['remada_curvada', 'Remada curvada com barra', 'puxar_h', ['barra'], 3, ['costas'], ['biceps', 'ombros'], 'barra', ['lombar'],
    ['Tronco inclinado e parado', 'Puxe na direção do umbigo'], { principal: true }],
  ['remada_baixa', 'Remada baixa na polia', 'puxar_h', ['polia'], 1, ['costas'], ['biceps'], 'polia', [],
    ['Peito aberto, sem balançar', 'Junte as escápulas no fim'], { inc: 5, principal: true }],
  ['remada_maquina', 'Remada na máquina com apoio', 'puxar_h', ['maquinas'], 1, ['costas'], ['biceps', 'ombros'], 'maquina', [],
    ['Peito colado no apoio', 'Volte até alongar as costas'], { principal: true }],
  ['remada_unilateral', 'Remada unilateral com halter', 'puxar_h', ['halteres', 'banco'], 1, ['costas'], ['biceps'], 'halter1', [],
    ['Um joelho e uma mão no banco', 'Puxe o cotovelo na direção do quadril'], { uni: true, inc: 2, principal: true }],
  ['remada_cavalinho', 'Remada cavalinho', 'puxar_h', ['maquinas'], 2, ['costas'], ['biceps', 'ombros'], 'maquina', ['lombar'],
    ['Costas neutras', 'Puxe sem subir o tronco'], { principal: true }],
  ['remada_apoiada', 'Remada com halteres e peito no banco', 'puxar_h', ['halteres', 'banco'], 1, ['costas'], ['biceps', 'ombros'], 'halter', [],
    ['Banco inclinado a cerca de 30°', 'Ombros longe das orelhas'], { principal: true }],
  ['remada_halteres', 'Remada em pé inclinado com halteres', 'puxar_h', ['halteres'], 1, ['costas'], ['biceps'], 'halter', ['lombar'],
    ['Apoie a testa ou uma mão se cansar a lombar', 'Puxe até a cintura'], { principal: true }],
  ['remada_invertida', 'Remada invertida na barra', 'puxar_h', ['smith'], 2, ['costas'], ['biceps', 'abdomen'], 'corpo', [],
    ['Corpo reto como uma prancha', 'Quanto mais baixa a barra, mais difícil']],
  ['remada_elastico', 'Remada com elástico', 'puxar_h', ['elastico'], 1, ['costas'], ['biceps'], 'elastico', [],
    ['Elástico preso na altura do umbigo', 'Segure 1 segundo atrás']],

  // ───────── Bíceps
  ['rosca_barra', 'Rosca direta com barra W', 'biceps', ['barra'], 1, ['biceps'], [], 'barra', ['punho'],
    ['Cotovelos parados ao lado do corpo', 'Desça até quase estender']],
  ['rosca_alternada', 'Rosca alternada com halteres', 'biceps', ['halteres'], 1, ['biceps'], [], 'halter', [],
    ['Gire a palma para cima na subida', 'Sem impulso do quadril']],
  ['rosca_martelo', 'Rosca martelo', 'biceps', ['halteres'], 1, ['biceps'], [], 'halter', [],
    ['Palmas uma de frente para a outra', 'Boa opção quando o punho incomoda']],
  ['rosca_polia', 'Rosca direta na polia', 'biceps', ['polia'], 1, ['biceps'], [], 'polia', [],
    ['Um passo para trás da polia', 'Tensão constante, sem descansar embaixo']],
  ['rosca_scott', 'Rosca Scott na máquina', 'biceps', ['maquinas'], 1, ['biceps'], [], 'maquina', [],
    ['Axilas no topo do apoio', 'Não estenda de forma brusca'], { inc: 2.5 }],
  ['rosca_inclinada', 'Rosca no banco inclinado', 'biceps', ['halteres', 'banco'], 2, ['biceps'], [], 'halter', ['ombro'],
    ['Braços atrás da linha do corpo', 'Carga menor que na rosca em pé']],
  ['rosca_elastico', 'Rosca com elástico', 'biceps', ['elastico'], 1, ['biceps'], [], 'elastico', [],
    ['Pise no elástico', 'Suba rápido, desça devagar']],

  // ───────── Tríceps
  ['triceps_corda', 'Tríceps na polia com corda', 'triceps', ['polia'], 1, ['triceps'], [], 'polia', [],
    ['Cotovelos colados no corpo', 'Abra a corda no fim']],
  ['triceps_barra', 'Tríceps na polia com barra', 'triceps', ['polia'], 1, ['triceps'], [], 'polia', [],
    ['Ombros parados', 'Estenda por completo']],
  ['triceps_testa', 'Tríceps testa com barra W', 'triceps', ['barra', 'banco'], 2, ['triceps'], [], 'barra', ['punho', 'ombro'],
    ['Desça a barra atrás da testa', 'Só o antebraço se move']],
  ['triceps_frances', 'Tríceps francês com halter', 'triceps', ['halteres'], 1, ['triceps'], [], 'halter1', ['ombro', 'cervical'],
    ['Cotovelos apontados para cima', 'Alongue bem atrás da cabeça']],
  ['triceps_coice', 'Tríceps coice com halter', 'triceps', ['halteres'], 1, ['triceps'], [], 'halter', [],
    ['Braço paralelo ao chão', 'Estenda e segure 1 segundo']],
  ['triceps_maquina', 'Tríceps na máquina', 'triceps', ['maquinas'], 1, ['triceps'], [], 'maquina', [],
    ['Ajuste o banco para o cotovelo ficar no eixo', 'Volte controlando']],
  ['supino_fechado', 'Supino fechado com barra', 'triceps', ['barra', 'banco'], 2, ['triceps'], ['peito'], 'barra', ['punho', 'ombro'],
    ['Mãos na largura dos ombros', 'Cotovelos perto do tronco']],
  ['triceps_elastico', 'Tríceps com elástico', 'triceps', ['elastico'], 1, ['triceps'], [], 'elastico', [],
    ['Prenda no alto', 'Cotovelos fixos']],
  ['flexao_fechada', 'Flexão fechada', 'triceps', [], 3, ['triceps'], ['peito'], 'corpo', ['punho', 'ombro'],
    ['Mãos sob o peito', 'Apoie os joelhos se precisar']],

  // ───────── Abdômen e tronco
  ['prancha', 'Prancha', 'core', [], 1, ['abdomen'], [], 'tempo', ['punho'],
    ['Quadril na linha dos ombros', 'Respire sem soltar o abdômen']],
  ['prancha_lateral', 'Prancha lateral', 'core', [], 1, ['abdomen'], [], 'tempo', ['ombro'],
    ['Cotovelo embaixo do ombro', 'Tempo por lado'], { uni: true }],
  ['inseto_morto', 'Inseto morto', 'core', [], 1, ['abdomen'], [], 'corpo', [],
    ['Lombar colada no chão', 'Estenda braço e perna opostos devagar']],
  ['perdigueiro', 'Perdigueiro', 'core', [], 1, ['abdomen'], ['gluteos'], 'corpo', [],
    ['Quatro apoios, coluna parada', 'Segure 2 segundos estendido']],
  ['pallof', 'Pallof press na polia', 'core', ['polia'], 1, ['abdomen'], [], 'polia', [],
    ['Resista à rotação', 'Estenda os braços à frente e volte'], { uni: true }],
  ['abdominal_polia', 'Abdominal na polia', 'core', ['polia'], 2, ['abdomen'], [], 'polia', ['lombar', 'cervical'],
    ['Enrole a coluna, sem puxar com os braços', 'Quadril parado'], { inc: 5 }],
  ['abdominal_maquina', 'Abdominal na máquina', 'core', ['maquinas'], 1, ['abdomen'], [], 'maquina', ['lombar'],
    ['Solte o ar ao fechar', 'Amplitude curta e lenta']],
  ['abdominal_infra', 'Elevação de pernas deitado', 'core', [], 2, ['abdomen'], [], 'corpo', ['lombar', 'quadril'],
    ['Mãos sob o quadril ajudam', 'Pare antes de a lombar sair do chão']],
  ['elevacao_pernas', 'Elevação de pernas na barra', 'core', ['barra_fixa'], 3, ['abdomen'], [], 'corpo', ['ombro', 'lombar', 'quadril'],
    ['Enrole o quadril no topo', 'Sem balanço']],
  ['abdominal_curto', 'Abdominal curto', 'core', [], 1, ['abdomen'], [], 'corpo', ['cervical'],
    ['Olhar para o teto', 'Tire só as escápulas do chão']],

  // ───────── Cardio
  ['caminhada_inclinada', 'Caminhada inclinada na esteira', 'cardio', ['ergometro'], 1, [], [], 'cardio', [],
    ['Dá para conversar em frases curtas', 'Não segure na barra']],
  ['corrida', 'Corrida leve', 'cardio', [], 2, [], [], 'cardio', ['joelho', 'quadril', 'lombar'],
    ['Comece alternando 2 min de corrida e 1 de caminhada', 'Passos curtos']],
  ['bicicleta', 'Bicicleta ergométrica', 'cardio', ['ergometro'], 1, [], [], 'cardio', [],
    ['Banco na altura do quadril', 'Joelho quase estende embaixo']],
  ['eliptico', 'Elíptico', 'cardio', ['ergometro'], 1, [], [], 'cardio', [],
    ['Pé inteiro no pedal', 'Baixo impacto']],
  ['escada', 'Simulador de escada', 'cardio', ['maquinas'], 2, [], [], 'cardio', ['joelho'],
    ['Tronco ereto', 'Ritmo que dê para manter até o fim']],
  ['bike_tiros', 'Tiros na bicicleta', 'cardio', ['ergometro'], 2, [], [], 'cardio', [],
    ['30 s forte e 90 s leve', 'Aqueça 5 minutos antes']],
  ['caminhada', 'Caminhada ao ar livre', 'cardio', [], 1, [], [], 'cardio', [],
    ['Ritmo firme', 'Também vale nos dias sem treino']],
];

// Segunda linha: entram quando falta equipamento ou quando a articulação pede uma opção mais leve.
const RESERVAS = new Set(['supino_solo', 'crucifixo_solo', 'flexora_polia', 'isometria_parede', 'remada_halteres', 'agachamento_corpo',
  'agachamento_caixa', 'ponte_gluteo', 'pull_through', 'quadril_elastico', 'elevacao_frontal_leve', 'landmine', 'pullover_halter',
  'panturrilha_corpo', 'flexora_deslizante', 'triceps_coice', 'terra_halter', 'subida_banco', 'flexao_inclinada', 'abdominal_curto',
  'leg_press_horizontal', 'remada_invertida', 'flexao_fechada', 'ponte_unilateral', 'stiff_unilateral', 'corrida', 'escada']);

export const EXERCICIOS = L.map(([id, nome, padrao, equip, nivel, prim, sec, carga, poupar, dicas, extra = {}]) => ({
  id, nome, padrao, equip, nivel, prim, sec, carga, poupar, dicas, reserva: RESERVAS.has(id), ...extra,
  inc: extra.inc ?? CARGAS[carga].inc,
}));

export const EX = Object.fromEntries(EXERCICIOS.map((e) => [e.id, e]));

export const nomeEx = (id) => EX[id]?.nome ?? 'Exercício removido';

export const linkVideo = (id) =>
  'https://www.youtube.com/results?search_query=' + encodeURIComponent(nomeEx(id) + ' execução correta');

/** Séries que contam para cada músculo: 1 no principal, meia no auxiliar. */
export function contribuicao(id) {
  const e = EX[id];
  if (!e) return {};
  const r = {};
  for (const m of e.prim) r[m] = (r[m] ?? 0) + 1;
  for (const m of e.sec) r[m] = (r[m] ?? 0) + 0.5;
  return r;
}
