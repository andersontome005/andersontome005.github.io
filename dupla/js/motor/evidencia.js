// De onde vêm as regras do app. Cada item diz a regra, a fonte e o quanto ela sustenta.

export const EVIDENCIAS = [
  { regra: '10 ou mais séries semanais por músculo para quem quer massa muscular', forca: 'Forte',
    fontes: [
      { t: 'Currier et al., 2026. Posição do American College of Sports Medicine: 137 revisões, mais de 30 mil pessoas', doi: '10.1249/MSS.0000000000003897' },
      { t: 'Schoenfeld et al., 2017. Dose e resposta do volume semanal', doi: '10.1080/02640414.2016.1210197' },
    ] },
  { regra: 'Para força, os exercícios principais vêm no começo do treino, com carga alta', forca: 'Forte',
    fontes: [{ t: 'Currier et al., 2026', doi: '10.1249/MSS.0000000000003897' }] },
  { regra: 'Não é preciso ir até a falha: parar 1 a 3 repetições antes dá resultado parecido', forca: 'Boa',
    fontes: [{ t: 'Refalo et al., 2023. Metanálise sobre proximidade da falha', doi: '10.1007/s40279-022-01784-y' }] },
  { regra: 'Descanso acima de 60 segundos entre séries', forca: 'Moderada',
    fontes: [{ t: 'Singer et al., 2024. Metanálise sobre intervalo entre séries', doi: '10.3389/fspor.2024.1429789' }] },
  { regra: 'Trocar exercícios a cada bloco, e não a cada treino', forca: 'Moderada',
    fontes: [{ t: 'Kassiano et al., 2022. Alguma variação planejada ajuda; variar demais atrapalha', doi: '10.1519/JSC.0000000000004258' }] },
  { regra: 'Semana de alívio no fim do bloco', forca: 'Consenso de treinadores',
    fontes: [{ t: 'Bell et al., 2023. Consenso Delphi sobre alívio de carga', doi: '10.1186/s40798-023-00633-0' }] },
  { regra: 'Proteína perto de 1,6 g por kg por dia para ganhar massa', forca: 'Forte',
    fontes: [{ t: 'Morton et al., 2018. Metanálise com 49 estudos', doi: '10.1136/bjsports-2017-097608' }] },
  { regra: 'Perder cerca de 0,7% do peso por semana preserva músculo e força', forca: 'Um ensaio com 24 atletas',
    fontes: [{ t: 'Garthe et al., 2011', doi: '10.1123/ijsnem.21.2.97' }] },
  { regra: 'Ganhar 0,25% a 0,5% do peso por semana na fase de massa', forca: 'Revisão narrativa',
    fontes: [{ t: 'Iraki et al., 2019', doi: '10.3390/sports7070154' }] },
  { regra: 'Gasto de repouso pela fórmula de Mifflin-St Jeor', forca: 'Fórmula validada em 498 adultos',
    fontes: [{ t: 'Mifflin et al., 1990', doi: '10.1093/ajcn/51.2.241' }] },
  { regra: 'Composição dos alimentos', forca: 'Tabela oficial',
    fontes: [{ t: 'TACO, 4ª edição. NEPA/UNICAMP, 2011' }] },
];
