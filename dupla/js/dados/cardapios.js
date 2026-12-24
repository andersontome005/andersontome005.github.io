// Modelos de refeição. Cada vaga lista opções em ordem de preferência e a porção de partida;
// o motor de nutrição ajusta as gramas de cada pessoa.

export const REFEICOES = {
  cafe: { nome: 'Café da manhã', ordem: 1 },
  lanche_manha: { nome: 'Lanche da manhã', ordem: 2 },
  almoco: { nome: 'Almoço', ordem: 3 },
  lanche_tarde: { nome: 'Lanche da tarde', ordem: 4 },
  jantar: { nome: 'Jantar', ordem: 5 },
  ceia: { nome: 'Ceia', ordem: 6 },
};

/** Quais refeições e que fatia da energia do dia, por número de refeições. */
export const DIVISOES = {
  3: { cafe: 0.27, almoco: 0.4, jantar: 0.33 },
  4: { cafe: 0.23, almoco: 0.34, lanche_tarde: 0.16, jantar: 0.27 },
  5: { cafe: 0.21, lanche_manha: 0.1, almoco: 0.3, lanche_tarde: 0.14, jantar: 0.25 },
  6: { cafe: 0.19, lanche_manha: 0.1, almoco: 0.28, lanche_tarde: 0.13, jantar: 0.22, ceia: 0.08 },
};

const FRUTAS = ['mamao', 'banana', 'maca', 'melao', 'laranja', 'manga', 'abacaxi', 'uva', 'pera', 'goiaba', 'tangerina', 'melancia'];
const SALADAS = ['salada_alface', 'salada_rucula', 'salada_repolho', 'salada_pepino'];
const LEGUMES = ['brocolis', 'cenoura', 'abobrinha', 'couve_flor', 'chuchu', 'vagem', 'abobora', 'beterraba', 'berinjela'];
const ARROZ = ['arroz', 'arroz_integral'];
const FEIJAO = ['feijao', 'feijao_preto', 'lentilha', 'feijao_fradinho'];
const LEITES = ['leite', 'leite_desnatado', 'leite_zero', 'leite_soja'];
const IOGURTES = ['iogurte', 'iogurte_desnatado', 'iogurte_zero'];
const CEREAL = ['aveia', 'aveia_sg'];
const OLEAGINOSAS = ['castanha_caju', 'amendoim', 'castanha_para', 'nozes', 'gergelim'];
const SUPLEMENTOS = ['whey', 'whey_zero', 'proteina_vegetal'];

const v = (op, g, extra = {}) => ({ op, g, ...extra });
const fruta = (g = 120, extra = {}) => v(FRUTAS, g, { rodar: true, ...extra });
const salada = () => v(SALADAS, 120, { rodar: true, fixo: true });
const legume = (op = LEGUMES, g = 80) => v(op, g, { rodar: true, opcional: true });
const azeite = (g = 5) => v(['azeite'], g);

export const MODELOS = [
  // Café da manhã
  { id: 'c_pao_ovo', em: ['cafe'], nome: 'Pão com ovos e fruta', itens: [v(['pao_frances', 'pao_integral'], 50), v(['ovo'], 100), v(LEITES, 200, { opcional: true }), fruta()] },
  { id: 'c_cuscuz', em: ['cafe'], nome: 'Cuscuz com ovo e queijo', itens: [v(['cuscuz_cafe'], 120), v(['ovo'], 100), v(['queijo_minas', 'mussarela'], 30, { opcional: true }), fruta()] },
  { id: 'c_tapioca', em: ['cafe'], nome: 'Tapioca recheada', itens: [v(['tapioca'], 60), v(['ovo'], 100), v(['mussarela', 'queijo_minas'], 15, { opcional: true }), fruta()] },
  { id: 'c_mingau', em: ['cafe'], nome: 'Mingau de aveia com banana', itens: [v(CEREAL, 45), v(LEITES, 250), v(['banana', 'banana_nanica', 'maca'], 75), v(['pasta_amendoim', 'castanha_para', 'gergelim'], 15, { opcional: true }), v(SUPLEMENTOS, 15, { suplemento: true })] },
  { id: 'c_iogurte', em: ['cafe'], nome: 'Iogurte com aveia e fruta', itens: [v(IOGURTES, 200), v(CEREAL, 30), fruta(), v(OLEAGINOSAS, 14, { opcional: true, rodar: true }), v(SUPLEMENTOS, 15, { suplemento: true })] },
  { id: 'c_integral', em: ['cafe'], nome: 'Sanduíche integral com ricota e ovo', itens: [v(['pao_integral', 'pao_frances'], 50), v(['ricota', 'queijo_minas'], 51), v(['ovo'], 50, { opcional: true }), fruta()] },
  { id: 'c_vegano_pao', em: ['cafe'], nome: 'Pão com tofu mexido e fruta', vegetal: true, itens: [v(['pao_integral', 'pao_frances', 'tapioca', 'cuscuz_cafe'], 50), v(['tofu'], 125), v(['leite_soja'], 200, { opcional: true }), fruta()] },
  { id: 'c_vegano_aveia', em: ['cafe'], nome: 'Mingau de aveia com pasta de amendoim', vegetal: true, itens: [v(CEREAL, 45), v(['leite_soja'], 250), v(['banana'], 75), v(['pasta_amendoim', 'castanha_para', 'gergelim'], 15), v(['proteina_vegetal'], 15, { suplemento: true })] },

  // Lanches
  { id: 'l_iogurte', em: ['lanche_manha', 'lanche_tarde', 'ceia'], nome: 'Iogurte com fruta', itens: [v(IOGURTES, 200), fruta(100), v(CEREAL, 15, { opcional: true })] },
  { id: 'l_fruta_castanha', em: ['lanche_manha', 'ceia'], nome: 'Fruta com castanhas', itens: [fruta(150), v(OLEAGINOSAS, 14, { rodar: true, opcional: true })] },
  { id: 'l_queijo_fruta', em: ['lanche_manha', 'lanche_tarde', 'ceia'], nome: 'Queijo com fruta', itens: [v(['queijo_minas', 'ricota'], 45), fruta(150)] },
  { id: 'l_ovos_fruta', em: ['lanche_manha', 'lanche_tarde'], nome: 'Ovos cozidos e fruta', itens: [v(['ovo'], 100), fruta(150)] },
  { id: 'l_sanduiche_frango', em: ['lanche_tarde', 'jantar'], nome: 'Sanduíche de frango', leve: true, itens: [v(['pao_integral', 'pao_frances', 'tapioca'], 50), v(['frango_desfiado'], 60), v(['ricota', 'requeijao'], 17, { opcional: true }), v(SALADAS, 80, { rodar: true, fixo: true }), fruta(100, { opcional: true })] },
  { id: 'l_sanduiche_atum', em: ['lanche_tarde', 'jantar'], nome: 'Sanduíche de atum', leve: true, itens: [v(['pao_integral', 'pao_frances', 'tapioca'], 50), v(['atum_recheio'], 60), v(['ricota', 'requeijao'], 17, { opcional: true }), v(SALADAS, 80, { rodar: true, fixo: true }), fruta(100, { opcional: true })] },
  { id: 'l_vitamina', em: ['lanche_tarde', 'ceia'], nome: 'Vitamina de banana com aveia', itens: [v(LEITES, 250), v(['banana', 'mamao', 'morango'], 75), v(CEREAL, 15), v(SUPLEMENTOS, 30, { suplemento: true })] },
  { id: 'l_batata_doce', em: ['lanche_tarde'], nome: 'Batata-doce com frango', itens: [v(['batata_doce_lanche'], 140), v(['frango_desfiado'], 60)] },
  { id: 'l_banana_pasta', em: ['lanche_manha', 'lanche_tarde', 'ceia'], nome: 'Banana com pasta de amendoim', vegetal: true, itens: [v(['banana', 'maca'], 112.5), v(['pasta_amendoim', 'castanha_para', 'gergelim'], 15), v(['leite_soja'], 200, { opcional: true })] },
  { id: 'l_tofu_pao', em: ['lanche_tarde', 'ceia'], nome: 'Pão com tofu temperado', vegetal: true, itens: [v(['pao_integral', 'tapioca'], 50), v(['tofu'], 100), fruta(100)] },

  // Almoço e jantar com preparo completo
  { id: 'a_frango', em: ['almoco', 'jantar'], nome: 'Arroz, feijão e frango grelhado', itens: [v(ARROZ, 125), v(FEIJAO, 80), v(['frango'], 120), legume(), salada(), azeite()] },
  { id: 'a_carne_moida', em: ['almoco', 'jantar'], nome: 'Arroz, feijão e carne moída', itens: [v(ARROZ, 125), v(FEIJAO, 80), v(['carne_moida'], 100), legume(['abobrinha', 'cenoura', 'vagem', 'chuchu']), salada(), azeite(2.5)] },
  { id: 'a_bife', em: ['almoco', 'jantar'], nome: 'Arroz, feijão, bife e couve', itens: [v(ARROZ, 125), v(['feijao_preto', 'feijao'], 80), v(['patinho'], 100), legume(['couve', 'brocolis'], 45), salada(), azeite(2.5)] },
  { id: 'a_sobrecoxa', em: ['almoco', 'jantar'], nome: 'Arroz, lentilha e sobrecoxa assada', itens: [v(ARROZ, 125), v(['lentilha', 'feijao'], 80), v(['sobrecoxa'], 110), legume(['cenoura', 'abobora', 'brocolis']), salada()] },
  { id: 'a_peixe', em: ['almoco', 'jantar'], nome: 'Peixe assado com batata', itens: [v(['batata', 'batata_doce'], 180), v(['peixe'], 150), legume(['brocolis', 'vagem', 'cenoura']), salada(), azeite(10)] },
  { id: 'a_macarrao', em: ['almoco', 'jantar'], nome: 'Macarrão com carne moída', itens: [v(['macarrao', 'batata', 'arroz'], 160), v(['carne_moida'], 100), legume(['abobrinha', 'berinjela', 'brocolis']), salada(), azeite(2.5)] },
  { id: 'a_lombo', em: ['almoco', 'jantar'], nome: 'Lombo assado, arroz e feijão', itens: [v(ARROZ, 125), v(FEIJAO, 80), v(['lombo'], 100), legume(['abobora', 'couve', 'chuchu']), salada(), azeite(2.5)] },
  { id: 'a_mandioca', em: ['almoco', 'jantar'], nome: 'Carne de panela com mandioca', itens: [v(['mandioca', 'batata'], 125), v(['coxao_mole'], 110), legume(['couve', 'abobrinha', 'cenoura'], 60), salada(), azeite(2.5)] },
  { id: 'a_batata_doce', em: ['almoco', 'jantar'], nome: 'Frango com batata-doce e legumes', itens: [v(['batata_doce', 'batata'], 180), v(['frango'], 130), legume(['brocolis', 'vagem', 'couve_flor']), salada(), azeite()] },
  { id: 'a_salmao', em: ['almoco', 'jantar'], nome: 'Salmão com arroz e legumes', itens: [v(ARROZ, 125), v(['salmao'], 110), legume(['vagem', 'brocolis', 'cenoura']), salada()] },
  { id: 'a_sardinha', em: ['almoco', 'jantar'], nome: 'Arroz, feijão e sardinha assada', itens: [v(ARROZ, 125), v(FEIJAO, 80), v(['sardinha'], 110), legume(), salada(), azeite()] },
  { id: 'a_ovos', em: ['almoco', 'jantar'], nome: 'Arroz, feijão, ovos e couve', itens: [v(ARROZ, 125), v(FEIJAO, 120), v(['ovo'], 150), legume(['couve', 'abobrinha', 'brocolis'], 45), salada()] },

  // Jantares rápidos
  { id: 'j_omelete', em: ['jantar'], nome: 'Omelete com salada e pão', leve: true, itens: [v(['ovo'], 150), v(['clara'], 66, { opcional: true }), v(['queijo_minas', 'mussarela'], 30, { opcional: true }), v(['pao_integral', 'pao_frances', 'batata_doce_lanche'], 50), salada(), azeite(2.5)] },
  { id: 'j_sopa', em: ['jantar'], nome: 'Sopa de legumes com frango', leve: true, itens: [v(['batata', 'mandioca'], 150), v(['frango_desfiado'], 110), v(['cenoura'], 66), v(['abobrinha', 'chuchu'], 69), v(['macarrao', 'arroz'], 60, { opcional: true }), azeite()] },
  { id: 'j_cuscuz_frango', em: ['jantar'], nome: 'Cuscuz com frango desfiado', leve: true, itens: [v(['cuscuz'], 150), v(['frango_desfiado'], 110), v(['queijo_minas'], 15, { opcional: true }), salada(), azeite(2.5)] },

  // Sem carne
  { id: 'v_tofu', em: ['almoco', 'jantar'], nome: 'Arroz, feijão e tofu grelhado', vegetal: true, itens: [v(ARROZ, 125), v(FEIJAO, 120), v(['tofu'], 200), legume(), salada(), azeite()] },
  { id: 'v_soja', em: ['almoco', 'jantar'], nome: 'Macarrão com proteína de soja', vegetal: true, itens: [v(['macarrao', 'batata', 'arroz'], 160), v(['soja_texturizada'], 150), legume(['abobrinha', 'berinjela', 'cenoura']), salada(), azeite()] },
  { id: 'v_soja_arroz', em: ['almoco', 'jantar'], nome: 'Arroz, lentilha e soja refogada', vegetal: true, itens: [v(ARROZ, 125), v(['lentilha', 'feijao'], 120), v(['soja_texturizada'], 125), legume(['couve', 'brocolis', 'abobora']), salada(), azeite()] },
  { id: 'v_batata_tofu', em: ['almoco', 'jantar'], nome: 'Batata-doce, feijão-fradinho e tofu', vegetal: true, itens: [v(['batata_doce', 'batata'], 180), v(['feijao_fradinho', 'feijao'], 120), v(['tofu'], 175), legume(['brocolis', 'vagem']), salada(), azeite()] },
];

export const MOD = Object.fromEntries(MODELOS.map((m) => [m.id, m]));

export const RESTRICOES = {
  lactose: { nome: 'Sem lactose', tags: ['lactose'] },
  leite: { nome: 'Alergia a leite', tags: ['leite', 'lactose'] },
  gluten: { nome: 'Sem glúten', tags: ['gluten'] },
  ovo: { nome: 'Sem ovo', tags: ['ovo'] },
  peixe: { nome: 'Sem peixe', tags: ['peixe'] },
  porco: { nome: 'Sem carne de porco', tags: ['porco'] },
  amendoim: { nome: 'Alergia a amendoim', tags: ['amendoim'] },
  castanha: { nome: 'Alergia a castanhas', tags: ['castanha'] },
  soja: { nome: 'Alergia a soja', tags: ['soja'] },
};

export const ESTILOS = {
  tudo: { nome: 'Como de tudo', tags: [] },
  vegetariano: { nome: 'Vegetariano', tags: ['carne', 'porco', 'peixe'] },
  vegano: { nome: 'Vegano', tags: ['carne', 'porco', 'peixe', 'ovo', 'leite', 'lactose'] },
};
