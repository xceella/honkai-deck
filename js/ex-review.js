// A nota confirma a elegibilidade. A descrição mecânica é uma síntese editorial
// cruzada com o TextMapPT e os vetores extraídos. Sem captura do cliente. O material do StarRailRes contém apenas nome e ícone.
export const EX_REVIEW = {
  revision:'4.7',
  notes:'https://www.hoyolab.com/article/47394097?reply=1',
  extraction:'252855699b4c177e7b249cfd92e57781ec455a67',
  effects:{
    '1204':{
      sourceType:'external_summary',
      source:'https://www.prydwen.gg/star-rail/characters/jing-yuan',
      text:'O Senhor dos Raios ganha 20 no limite de golpes e age ao atingir o máximo. No início da batalha e após cada ação dele, a janela de quatro turnos concede 240% de Dano a Jing Yuan e 6/12 golpes adicionais por Perícia/Suprema. A frequência das ações fica fora do índice.',
      ptKey:'6698854740950172452',damage:240,cap:20,skill:6,ultimate:12,turns:4
    },
    '1213':{
      sourceType:'external_summary',
      source:'https://www.prydwen.gg/star-rail/characters/imbibitor-lunae',
      text:'O limite de Squama Sacrosancta aumenta em 1. A cada 5 Pontos de Perícia consumidos pelos aliados, a janela concede 240% de Dano por três turnos e um Ataque Extra de seis golpes (500% do ATQ no total por alvo, em área), tratado como Dano de ATQ Básico. Recupera 1 Squama Sacrosancta. A rotação fica fora do índice.',
      ptKey:'12681617656812807847',damage:240,cost:5,cap:1,gain:1,turns:3,hits:6,total:500
    },
    '1308':{
      sourceType:'external_summary',
      source:'https://www.prydwen.gg/star-rail/characters/acheron',
      text:'Após ataque de aliado contra alvo com Nó Rubro, Acheron desfere um Ataque Extra de 300% de ATQ em área e mais seis golpes aleatórios de 80% de ATQ. Conta como Suprema e recebe O Abismo. Ganha 1 Sonho Retalhado e aplica 1 Nó Rubro ao alvo com mais acúmulos. Uma ativação por rodada, com reinício no início da rodada de Acheron. A frequência e a distribuição dos golpes ficam fora do índice.',
      ptKey:'4970627269009696231',area:300,bounce:80,hits:6,gain:1,limit:1
    }
  }
};

export function exOrigin(review) {
  if(review.sourceType==='in_game_verified') return 'Texto conferido no jogo';
  if(review.sourceType==='external_summary') return 'Resumo externo revisado';
  throw Error('Procedência EX inválida');
}
