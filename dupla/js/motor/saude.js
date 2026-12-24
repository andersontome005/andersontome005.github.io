// Triagem de saúde: define o que o app pode montar sozinho e o que depende de um profissional.

export const CONDICOES = {
  coracao: 'Problema no coração, dor no peito ou falta de ar fora do normal ao fazer esforço',
  pressao: 'Pressão alta sem controle',
  desmaio: 'Desmaio ou tontura forte nos últimos 12 meses',
  diabetes: 'Diabetes com insulina ou remédio que baixa a glicose',
  renal: 'Doença nos rins',
  gestante: 'Gestação',
  amamentando: 'Amamentando',
  cirurgia: 'Cirurgia ou lesão em recuperação',
  alimentar: 'Transtorno alimentar, atual ou no passado',
  outro: 'Outra condição acompanhada por médico',
};

/**
 * treino: ok | liberacao (precisa confirmar avaliação médica) | nao
 * comida: ok | sem_deficit | nao
 * semNumeros: esconde calorias, metas e peso
 */
export function avaliarSaude(condicoes = [], liberado = false) {
  const tem = (...l) => l.some((c) => condicoes.includes(c));
  const textosTreino = [], textosComida = [];
  let treino = 'ok';
  let comida = 'ok';

  if (tem('coracao', 'pressao', 'desmaio', 'diabetes', 'renal', 'cirurgia', 'outro')) {
    treino = liberado ? 'ok' : 'liberacao';
    if (!liberado) textosTreino.push('Antes do primeiro treino, passe por avaliação médica. Quando tiver a liberação, marque em Saúde, no perfil, e o app monta o plano.');
  }
  if (tem('gestante')) {
    treino = 'nao';
    textosTreino.push('O app não monta treino para gestantes. Siga o plano de quem acompanha o pré-natal.');
  }
  if (tem('diabetes')) {
    comida = 'sem_deficit';
    textosComida.push('Com insulina ou remédio que baixa a glicose, mudar treino ou comida pode causar hipoglicemia. Mostre o cardápio à equipe que acompanha você antes de seguir.');
  }
  if (tem('renal')) {
    comida = 'nao';
    textosComida.push('Com doença nos rins, a quantidade de proteína precisa ser definida por nutricionista. O app não monta o cardápio.');
  }
  if (tem('gestante', 'amamentando')) {
    comida = 'nao';
    textosComida.push('Na gestação e na amamentação, o plano alimentar deve vir do pré-natal ou de nutricionista. O app não monta o cardápio.');
  }
  if (tem('alimentar')) {
    comida = 'nao';
    textosComida.unshift('O app deixa de fora cardápio, calorias e peso. Essa parte fica com o profissional que acompanha você. Se ainda não tem um, vale procurar. Treino e cargas funcionam normalmente.');
  }
  // Conservador: quem marcou alguma condição treina mais longe da falha.
  const cautela = tem('coracao', 'pressao', 'desmaio', 'diabetes', 'renal', 'cirurgia', 'outro', 'amamentando');
  return { treino, comida, cautela, semNumeros: tem('alimentar'), textosTreino, textosComida, textos: [...textosTreino, ...textosComida] };
}
